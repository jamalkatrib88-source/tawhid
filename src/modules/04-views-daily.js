// =========================================================================
// 5. RENDER: TAB 1 — TODAY
// =========================================================================
function renderToday() {
  const A = computeAnalytics(STATE.metricMode, "all");
  const ds = STATE.selectedDate;
  const hlog = DB.habitLogs[ds];
  const tlog = DB.taskLogs[ds];
  const activeOffices = getActiveOffices();
  const enteredCount = hlog ? activeOffices.filter(o => hlog.scores && hlog.scores[o.id] !== undefined).length : 0;
  const todayHabits = getDayHabitsWeighted(ds, STATE.metricMode === "capped");
  const todayTasks = getDayTasksScore(ds, STATE.metricMode === "capped");
  const revDay = getReviewDay();
  const isReviewDay = (parseISO(ds).getDay() === revDay);
  const maxT = getMaxTasks();

  const topPriority = A.sortedByPriority[0];
  const worstMom = A.sortedByMom[0];
  const nmtOffices = A.officeStats.filter(o => o.status === "نشط" && o.neverMissTwice);
  const topGrow = [...A.officeEvolution].sort((a, b) => b.growth - a.growth)[0];
  const corrs = computeOfficeCorrelations(A, STATE.metricMode === "capped");
  const keystone = corrs[0] || null;

  const todayFocusMin = (DB.focusLogs || []).filter(x => x.date === getTodayISO()).reduce((s, x) => s + (x.minutes || 0), 0);
  const curYM = ds.slice(0, 7);
  const cap = Number(DB.settings.monthlyBudgetCap) || 500;
  const spentMo = (DB.spending || []).filter(s => s.decision === "شراء" && (s.date || "").startsWith(curYM) && s.category !== "صدقة وإحسان").reduce((a, b) => a + (Number(b.amount) || 0), 0);
  const cur = getCurrency();

  const tom = addDaysISO(ds, 1);
  const daySeed = parseISO(ds).getDate();
  const suggestions = A.sortedByPriority.slice(0, 3).map((o, i) => {
    const oh = DB.habits.filter(h => h.officeId === o.id);
    const pick = oh.length ? oh[(daySeed + i) % oh.length] : null;
    return { office: o, habit: pick };
  }).filter(x => x.habit);

  const dayComplete = enteredCount === activeOffices.length && activeOffices.length > 0 && todayTasks !== null;

  const ringVal = todayHabits !== null ? todayHabits : 0;
  const ringPctClamped = Math.max(0, Math.min(1, ringVal));
  const ringCirc = 2 * Math.PI * 44;
  const ringOff = ringCirc * (1 - ringPctClamped);
  const ringColor = todayHabits === null ? "var(--muted)" : (todayHabits >= 1 ? "var(--green)" : (todayHabits >= (DB.settings.officeTarget || 0.85) ? "var(--gold)" : "var(--red)"));

  let html = "";

  const remDays = parseInt(DB.settings.backupRemindDays, 10) || 0;
  if (remDays > 0) {
    const lastB = PREFS.lastBackupDate;
    const overdue = !lastB || daysBetweenISO(lastB, getTodayISO()) >= remDays;
    if (overdue) {
      html += `<div class="card" style="border-right:4px solid var(--blue);background:var(--blue-bg);padding:10px 12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="font-size:12px;font-weight:700;color:var(--blue);">💾 تذكير أمان: ${lastB ? 'آخر نسخة احتياطية كانت بتاريخ ' + lastB : 'لم تأخذ نسخة احتياطية بعد'}</div>
          <button class="btn xs blue" onclick="STATE.tab='rules';STATE.rulesSubTab='sync';syncTopbar();render()">نسخ الآن</button>
        </div>
      </div>`;
    }
  }

  if (STATE.emergencyMode) {
    html += `<div class="card" style="border:2px solid var(--gold);background:var(--amber-bg);">
      <div class="card-head">
        <h3 class="card-title">🛡️ وضع الطوارئ (الحد الأدنى المستدام)</h3>
        <button class="btn sm secondary" onclick="toggleEmergency()">إنهاء</button>
      </div>
      <div class="small-note" style="margin-bottom:8px;">طبّق هذه الدروع لحماية السلسلة في الأيام الصعبة:</div>
      ${DB.offices.filter(o => o.status === "نشط" && o.weight >= 0.08).slice(0,6).map(o => `
        <div class="shield-box" style="background:var(--card);margin-bottom:6px;">
          <b>${escHtml(o.icon || "📌")} ${escHtml(o.name)}</b> <span class="badge muted">${o.minutes}د</span><br>
          <span>${escHtml(o.shield)}</span>
        </div>`).join("")}
    </div>`;
  }

  html += `<div class="card hero-card">
    <div class="card-head" style="margin-bottom:4px;">
      <h3 class="card-title">${dayComplete ? "🌟 يوم مكتمل بامتياز" : "🧭 جاهزية اليوم"} <span class="badge muted">${shortDate(ds)}</span></h3>
      <div style="display:flex;gap:5px;align-items:center;">
        <button type="button" class="btn xs secondary" onclick="openEndOfDaySummaryModal()">📋 ملخص اليوم</button>
        <div class="seg" style="width:126px;">
          <button class="${STATE.metricMode==='actual'?'active':''}" onclick="STATE.metricMode='actual';render()">فعلي</button>
          <button class="${STATE.metricMode==='capped'?'active':''}" onclick="STATE.metricMode='capped';render()">منضبط</button>
        </div>
      </div>
    </div>
    <div class="hero-layout">
      <div class="hero-ring-wrap-lg" onclick="switchTab('habits')" title="اضغط لفتح تبويب العادات">
        <svg viewBox="0 0 124 124">
          <circle cx="62" cy="62" r="52" fill="none" stroke="var(--border)" stroke-width="8"/>
          <circle cx="62" cy="62" r="52" fill="none" stroke="${ringColor}" stroke-width="8" stroke-linecap="round"
            stroke-dasharray="${(2*Math.PI*52).toFixed(1)}" stroke-dashoffset="${((2*Math.PI*52)*(1-ringPctClamped)).toFixed(1)}" style="transition:stroke-dashoffset 0.45s ease;"/>
          <circle cx="62" cy="62" r="41" fill="none" stroke="rgba(29,78,216,0.16)" stroke-width="6"/>
          <circle cx="62" cy="62" r="41" fill="none" stroke="#1D4ED8" stroke-width="6" stroke-linecap="round"
            stroke-dasharray="${(2*Math.PI*41).toFixed(1)}" stroke-dashoffset="${((2*Math.PI*41)*(1-Math.max(0,Math.min(1,todayTasks||0)))).toFixed(1)}" style="transition:stroke-dashoffset 0.45s ease;"/>
          <circle cx="62" cy="62" r="32" fill="none" stroke="rgba(16,185,129,0.16)" stroke-width="4.5"/>
          <circle cx="62" cy="62" r="32" fill="none" stroke="#10B981" stroke-width="4.5" stroke-linecap="round"
            stroke-dasharray="${(2*Math.PI*32).toFixed(1)}" stroke-dashoffset="${((2*Math.PI*32)*(1-Math.max(0,Math.min(1,todayFocusMin/60)))).toFixed(1)}" style="transition:stroke-dashoffset 0.45s ease;"/>
        </svg>
        <div class="hero-ring-center">
          <span class="hero-ring-val" style="color:${ringColor};">${todayHabits !== null ? Math.round(todayHabits * 100) + '%' : '—'}</span>
          <span class="hero-ring-lbl">${enteredCount}/${activeOffices.length} مكتب</span>
        </div>
      </div>
      <div class="hero-stats-col">
        <div class="hero-stat v41-tap" onclick="openStreakInspector3D()" title="اضغط لفتح تفاصيل السلسلة">
          <span class="v41-tap-hint">↖</span>
          <span class="hero-stat-l">🔥 السلسلة النشطة</span>
          <span class="hero-stat-v">${A.curStreak} يوم</span>
        </div>
        <div class="hero-stat v41-tap" onclick="switchTab('tasks')" title="اضغط لفتح مهام اليوم">
          <span class="v41-tap-hint">↖</span>
          <span class="hero-stat-l">🎯 مهام اليوم</span>
          <span class="hero-stat-v">${fmtPct(todayTasks, 0)}</span>
        </div>
        <div class="hero-stat v41-tap" onclick="jumpToDash('timeline')" title="اضغط لعرض المسار الزمني في القيادة">
          <span class="v41-tap-hint">↖</span>
          <span class="hero-stat-l">📈 الزخم 7أ/30ي</span>
          <span class="hero-stat-v" style="color:${A.momentum>=0?'var(--green)':'var(--red)'};">${A.momentum>=0?'▲+':'▼'}${fmtPct(A.momentum, 0)}</span>
        </div>
        <div class="hero-stat v41-tap" onclick="openUnifiedInspector3D()" title="اضغط لتفاصيل المؤشر الموحد والاستقرار">
          <span class="v41-tap-hint">↖</span>
          <span class="hero-stat-l">⚖️ الاستقرار</span>
          <span class="hero-stat-v">${fmtPct(A.stability, 0)}</span>
        </div>
      </div>
    </div>
    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;">
      <button type="button" class="v41-mini-legend-btn" onclick="switchTab('habits')">● عادات <b>${fmtPct(todayHabits,0)}</b></button>
      <button type="button" class="v41-mini-legend-btn" style="color:#1D4ED8;" onclick="switchTab('tasks')">● مهام <b>${fmtPct(todayTasks,0)}</b></button>
      <button type="button" class="v41-mini-legend-btn" style="color:#10B981;" onclick="openFocusTimerModal()">● تركيز <b>${todayFocusMin}/60د</b></button>
      <button type="button" class="v41-mini-legend-btn" onclick="openUnifiedInspector3D()">الموحّد: <b>${fmtPct(A.unifiedScore,1)}</b> ↖</button>
    </div>
    <div class="hero-cap-bar v41-tap" onclick="jumpToAdmin('spending')" title="اضغط لفتح سجل الإنفاق الذكي">
      <div class="hero-cap-meta">
        <span>💰 سقف الكفاية الشهري <span style="opacity:0.7;">(اضغط للتفاصيل ↖)</span></span>
        <span style="color:${spentMo>cap?'var(--red)':'var(--green)'};">${spentMo.toFixed(0)} / ${cap} ${escHtml(cur)}</span>
      </div>
      <div class="prog-wrap" style="height:7px;"><div class="prog-fill" style="width:${Math.min(100,Math.round((spentMo/Math.max(1,cap))*100))}%;background:${spentMo>cap?'var(--red)':(spentMo>cap*0.8?'var(--gold)':'var(--green)')};"></div></div>
    </div>
  </div>`;

  const backlogN = (DB.taskBacklog || []).length;
  html += `<div class="quick-dock" role="toolbar" aria-label="إجراءات سريعة">
    <button type="button" class="qd-btn" onclick="openSpeedCheckinModal()">
      <span class="qd-circle" style="background:linear-gradient(135deg,#15803D,#059669);"><svg class="v46-qd-ico" viewBox="0 0 24 24"><path d="M13 2 3 14h8l-1 8 10-12h-8l1-8z"/></svg></span>
      <span class="qd-lbl">تسجيل 30ث</span>
    </button>
    <button type="button" class="qd-btn" onclick="openFocusTimerModal()">
      <span class="qd-circle" style="background:linear-gradient(135deg,#1D4ED8,#2563EB);"><svg class="v46-qd-ico" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9 2h6"/></svg></span>
      <span class="qd-lbl">تركيز</span>
    </button>
    <button type="button" class="qd-btn" onclick="openTaskBacklogModal()">
      ${backlogN ? `<span class="qd-badge">${backlogN}</span>` : ""}
      <span class="qd-circle" style="background:linear-gradient(135deg,#7C3AED,#5B21B6);"><svg class="v46-qd-ico" viewBox="0 0 24 24"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span>
      <span class="qd-lbl">الوارد</span>
    </button>
    <button type="button" class="qd-btn" onclick="openQuickSpendingModal()">
      <span class="qd-circle" style="background:linear-gradient(135deg,#D97706,#B45309);"><svg class="v46-qd-ico" viewBox="0 0 24 24"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg></span>
      <span class="qd-lbl">بيت المال</span>
    </button>
  </div>`;

  const isTodaySelected = (ds === getTodayISO());
  const nowHour = new Date().getHours();
  const sThresh = DB.settings.streakThreshold ?? 0.80;
  const curDayScoreVal = todayHabits !== null ? todayHabits : 0;
  if (isTodaySelected && nowHour >= 18 && curDayScoreVal < sThresh && activeOffices.length > 0) {
    const gapNeeded = Math.max(0, sThresh - curDayScoreVal);
    const weightsMap = getNormalizedOfficeWeights();
    const unfinished = activeOffices
      .filter(o => !hlog || !hlog.scores || typeof hlog.scores[o.id] !== "number" || hlog.scores[o.id] < 1)
      .sort((a, b) => (weightsMap[b.id] || 0) - (weightsMap[a.id] || 0));
    const bestSaver = unfinished[0];
    html += `<div class="card v38-streak-card">
      <div class="card-head" style="margin-bottom:5px;">
        <h3 class="card-title">🛡️ تنبيه حماية السلسلة المسائي</h3>
        <span class="badge amber">متبقي +${fmtPct(gapNeeded, 0)}</span>
      </div>
      <div class="small-note" style="margin-bottom:7px;color:var(--text);">
        أداؤك الحالي اليوم <b>${fmtPct(curDayScoreVal, 0)}</b> والحد الأدنى لحماية سلسلتك (<b>${A.curStreak} يوم</b>) هو <b>${fmtPct(sThresh, 0)}</b>.
        ${bestSaver ? `أسرع خطوة الآن: إتمام <b>${escHtml((bestSaver.icon||'')+' '+bestSaver.name)}</b> (وزنه ${fmtPct(weightsMap[bestSaver.id]||0, 0)}).` : ''}
      </div>
      ${bestSaver ? `<button type="button" class="btn xs green" onclick="STATE.openOfficeId='${bestSaver.id}';switchTab('habits')">← افتح ${escHtml(bestSaver.name)} الآن</button>` : ''}
    </div>`;
  }

  html += renderSmartTimeModeCard(ds);
  if (typeof renderV48SmartRolloverCard === 'function') html += renderV48SmartRolloverCard(ds);
  if (typeof renderV48Finance24hBanner === 'function') html += renderV48Finance24hBanner();
  if (typeof renderV48PredictiveRadarCard === 'function') html += renderV48PredictiveRadarCard();

  html += `<div class="card v41-pop-card" style="border-right:4px solid var(--gold);">
    <div class="card-head" style="margin-bottom:6px;">
      <h3 class="card-title">🎯 أولوية الآن ونبض الأداء</h3>
      <button type="button" class="btn xs secondary" onclick="jumpToDash('cause')">السبب والنتيجة ◀</button>
    </div>
    ${topPriority ? `
      <div class="v41-tap" onclick="openOfficeQuickPopup3D('${topPriority.id}')" style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
        <div style="font-weight:900;font-size:14.5px;">${escHtml(topPriority.icon||'📌')} ${escHtml(topPriority.name)} <span class="badge muted">${fmtPct(topPriority.normWeight,0)}</span> <span class="badge muted">${fmtPct(topPriority.avg,0)}</span></div>
        <span class="badge ${topPriority.decType}">${topPriority.decision} ↖</span>
      </div>
      <div class="shield-box v41-tap" onclick="openOfficeQuickPopup3D('${topPriority.id}')">
        <b>الإشارة:</b> ${escHtml(topPriority.cue)}<br>
        <b>← الإجراء الفوري:</b> ${escHtml(topPriority.shield)}
      </div>
      ${nmtOffices.length ? `<div class="small-note" style="margin-top:4px;">🔁 <b>لا تفوّت مرتين:</b> اضغط لأي مكتب للتسجيل الفوري:</div>
        <div class="v41-link-bar" style="margin-top:5px;margin-bottom:4px;">
          ${nmtOffices.map(o => `<button type="button" class="v41-pill-btn" onclick="openOfficeQuickPopup3D('${o.id}')">${escHtml(o.icon||'📌')} ${escHtml(o.name)} ↖</button>`).join("")}
        </div>` : ""}
      <div class="v44-divider-soft"></div>
    ` : ""}
    ${topGrow ? `<div class="insight-row v41-insight-tap" onclick="openOfficeQuickPopup3D('${topGrow.id}')"><span class="insight-ico">🚀</span><span style="flex:1;">أقوى تصاعد: <b>${escHtml(topGrow.name)}</b> (${topGrow.growth>=0?'+':''}${fmtPct(topGrow.growth, 0)} آخر 14ي)</span><span class="badge green">فتح ↖</span></div>` : ""}
    ${worstMom && worstMom.mom < -0.02 ? `<div class="insight-row v41-insight-tap" onclick="openOfficeQuickPopup3D('${worstMom.id}')"><span class="insight-ico">⚠️</span><span style="flex:1;">يحتاج انتباهاً: <b>${escHtml(worstMom.name)}</b> (${fmtPct(worstMom.mom, 1)} آخر 7أ)</span><span class="badge red">معالجة ↖</span></div>` : `<div class="insight-row v41-insight-tap" onclick="jumpToDash('timeline')"><span class="insight-ico">✅</span><span style="flex:1;">وتيرتك متماسكة بلا هبوط حاد في آخر 7 أيام</span><span class="badge muted">المسار ↖</span></div>`}
    ${keystone ? `<div class="insight-row v41-insight-tap" onclick="jumpToCauseEffect('O:${keystone.office.id}')"><span class="insight-ico">🧠</span><span style="flex:1;">المكتب القائد: <b>${escHtml(keystone.office.name)}</b> (تأثير <b>${Math.round(keystone.r * 100)}%</b> على المنظومة)</span><span class="badge blue">تحليل ↖</span></div>` : ""}
  </div>`;

  const plannedCount = tlog ? (tlog.tasks || []).slice(0, maxT).filter(t => t.name).length : 0;
  html += `<div class="card">
    <div class="card-head"><h3 class="card-title">📋 روتين اليوم في 3 خطوات</h3><span class="badge muted">العبء اليومي: ${A.totalMinutes}د</span></div>
    <div class="step-card" onclick="switchTab('habits')">
      <div class="row-flex" style="flex:1;">
        <span class="step-num">1</span>
        <div>
          <div style="font-weight:800;">تسجيل عادات المكاتب (${activeOffices.length} نشط)</div>
          <div class="small-note">مُدخل ${enteredCount}/${activeOffices.length} • بلا جمع ذهني</div>
        </div>
      </div>
      <span class="badge ${enteredCount===activeOffices.length?'green':'amber'}">${enteredCount===activeOffices.length?'✓ مكتمل':'ابدأ ◀'}</span>
    </div>
    <div class="step-card" onclick="switchTab('tasks')">
      <div class="row-flex" style="flex:1;">
        <span class="step-num">2</span>
        <div>
          <div style="font-weight:800;">تقييم مهام اليوم (${plannedCount} مهام مخططة)</div>
          <div class="small-note">${todayTasks!==null ? 'الإنجاز الحالي: '+fmtPct(todayTasks,0) : 'بانتظار التقييم المسائي'}</div>
        </div>
      </div>
      <span class="badge ${todayTasks!==null?'green':'amber'}">${todayTasks!==null?'✓ مُقيَّم':'قيّم ◀'}</span>
    </div>
    <div class="step-card" onclick="setSelectedDate('${tom}');switchTab('tasks')">
      <div class="row-flex" style="flex:1;">
        <span class="step-num">3</span>
        <div>
          <div style="font-weight:800;">التخطيط المسائي لمهام الغد (${shortDate(tom)})</div>
          <div class="small-note">حد أقصى ${maxT} مهام (قابل للتعديل من الإعدادات)</div>
        </div>
      </div>
      <span class="badge blue">خطط ◀</span>
    </div>
  </div>`;

  const openTom = STATE.showTomSuggestions !== null ? !!STATE.showTomSuggestions : (new Date().getHours() >= 17);
  html += `<div class="card">
    <div class="v44-collapse-bar" onclick="STATE.showTomSuggestions=${!openTom};render()">
      <h3 class="card-title">💡 مقترحات ذكية لغدٍ (${shortDate(tom)})</h3>
      <div style="display:flex;align-items:center;gap:6px;">
        <span class="badge muted">${suggestions.length} أولويات</span>
        <span class="small-note" style="font-weight:900;">${openTom ? '▲' : '▼'}</span>
      </div>
    </div>
    ${openTom ? `<div style="margin-top:6px;">
      ${suggestions.map(s => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 0;border-bottom:1px solid var(--border);">
          <div class="v41-tap" onclick="openOfficeQuickPopup3D('${s.office.id}')" style="flex:1;">
            <div style="font-weight:700;font-size:13px;">${escHtml(shortHabitName(s.habit.name))}</div>
            <div class="small-note">${escHtml(s.office.icon||'📌')} ${escHtml(s.office.name)} • ${fmtPct(s.office.avg,0)} • سلسلة ${s.office.oStreak}ي <span style="color:var(--accent);font-weight:800;">↖</span></div>
          </div>
          <button class="btn sm" onclick="adoptTomorrowSuggestionById('${s.habit.id}')">+ للغد</button>
        </div>
      `).join("")}
    </div>` : `<div class="small-note" style="margin-top:4px;">اضغط لعرض أفضل 3 عادات مقترحة لإضافتها إلى مهام الغد بضغطة واحدة.</div>`}
  </div>`;

  const reviewItems = DB.lists.weeklyReviewItems || [];
  const rev = (DB.weeklyReviews && DB.weeklyReviews[ds]) || [];
  const revDone = reviewItems.filter((_, i) => !!rev[i]).length;
  const wkNote = (DB.weeklyNotes && DB.weeklyNotes[ds]) || { lesson: "", nextFocus: "" };
  const wkArchiveCount = Object.keys(DB.weeklyNotes || {}).filter(k => {
    const n = DB.weeklyNotes[k];
    return n && ((n.lesson && n.lesson.trim()) || (n.nextFocus && n.nextFocus.trim()));
  }).length;
  const openWeekly = STATE.showWeeklyReview !== null ? !!STATE.showWeeklyReview : (isReviewDay || revDone > 0);
  html += `<div class="card" style="${isReviewDay ? 'border:2px solid var(--green);' : ''}">
    <div class="v44-collapse-bar" onclick="STATE.showWeeklyReview=${!openWeekly};render()">
      <h3 class="card-title">${isReviewDay ? `🕌 المراجعة الأسبوعية (اليوم ${AR_DAYS[revDay]}!)` : `📋 المراجعة الأسبوعية (${AR_DAYS[revDay]})`}</h3>
      <div style="display:flex;gap:5px;align-items:center;">
        <button type="button" class="btn xs secondary" onclick="event.stopPropagation();openWeeklyArchiveModal()">📜 الأرشيف (${wkArchiveCount})</button>
        <span class="badge ${revDone===reviewItems.length && reviewItems.length?'green':'muted'}">${revDone}/${reviewItems.length}</span>
        <span class="small-note" style="font-weight:900;">${openWeekly ? '▲' : '▼'}</span>
      </div>
    </div>
    ${openWeekly ? `
      <div style="margin-top:8px;">
        ${reviewItems.map((txt, i) => `
          <label style="display:flex;align-items:center;gap:8px;padding:6px 0;cursor:pointer;font-size:12.5px;">
            <input type="checkbox" ${rev[i]?'checked':''} onchange="toggleWeeklyCheck(${i})" style="width:18px;height:18px;accent-color:var(--green);">
            <span style="${rev[i]?'text-decoration:line-through;color:var(--muted);':''}">${escHtml(txt)}</span>
          </label>
        `).join("")}
        <div class="v38-wk-journal">
          <div>
            <label class="flbl">💡 أهم درس مستفاد هذا الأسبوع</label>
            <textarea rows="2" placeholder="ما الذي نجح هذا الأسبوع وما العائق الذي ستزيله؟" oninput="setWeeklyNoteField('lesson', this.value)">${escHtml(wkNote.lesson || '')}</textarea>
          </div>
          <div>
            <label class="flbl">🎯 التركيز الواحد للأسبوع القادم</label>
            <input type="text" placeholder="أولوية واحدة واضحة للأسبوع القادم..." value="${escHtml(wkNote.nextFocus || '')}" oninput="setWeeklyNoteField('nextFocus', this.value)">
          </div>
        </div>
      </div>
    ` : `<div class="small-note" style="margin-top:4px;">موعدها الأسبوعي يوم <b>${AR_DAYS[revDay]}</b> — اضغط هنا للفتح المبكر أو لتصفح أرشيف الدروس.</div>`}
  </div>`;

  return html;
}

function renderOfficeCardHTML(o, st, log, ds) {
  const score = log.scores ? log.scores[o.id] : undefined;
  const isOpen = STATE.expandAllOffices || STATE.openOfficeId === o.id;
  const prevScore = getDayOfficeScore(addDaysISO(ds, -1), o.id, false);
  const oRules = DB.rules.filter(r => r.officeId === o.id);
  const oRuleTip = oRules.length ? oRules[parseISO(ds).getDate() % oRules.length] : null;
  const showShield = STATE.emergencyMode || !!STATE.officeShieldMap[o.id];
  const oHabits = DB.habits.filter(h => h.officeId === o.id);
  const scoreText = score === "exempt" ? "معفى" : (typeof score === "number" ? fmtPct(score, 0) : "—");
  const borderCls = st && st.neverMissTwice && score === undefined ? "alert-border" : (typeof score === "number" && score >= (DB.settings.officeTarget||0.85) ? "good-border" : "");

  const isNum = typeof score === "number";
  const pctC = isNum ? Math.max(0, Math.min(1, score)) : 0;
  const dCirc = 2 * Math.PI * 21;
  const dCol = score === "exempt" ? "#60A5FA" : (!isNum ? "var(--border)" : (score >= 1 ? "#15803D" : (score >= 0.75 ? "#D97706" : "#DC2626")));

  return `<div id="officeCard_${o.id}" class="office-card ${isOpen?'open':''} ${borderCls}" style="${o.status!=='نشط'?'opacity:0.65;':''}${o.color && !borderCls ? 'border-right:4px solid '+escHtml(o.color)+';' : ''}">
    <div class="office-head" onclick="toggleOfficeAccordion('${o.id}')">
      <div class="office-head-left">
        <div class="office-name">
          <span>${escHtml(o.icon || '📌')} ${escHtml(o.name)}</span>
          <span class="badge muted">${fmtPct(o.weight,0)}</span>
          ${o.status!=='نشط'?`<span class="badge muted">متوقف</span>`:''}
          ${st && o.status==='نشط' ? `<button type="button" class="badge v41-tap ${st.oStreak>=7?'green':'muted'}" style="border:none;font-family:inherit;" onclick="event.stopPropagation();openHabitDrillDownModal('${o.id}')" title="تحليل عادات المكتب">🔥 ${st.oStreak}ي ↖</button>` : ""}
          ${st && st.neverMissTwice && score===undefined && o.status==='نشط' ? `<span class="badge red">لا تفوّت مرتين</span>` : ""}
        </div>
        <div class="office-meta">${escHtml(o.axis)} • أمس: <b>${fmtPct(prevScore,0)}</b> • 7أ: ${st?fmtPct(st.a7,0):'—'}</div>
        <div class="habit-mini-dots">${oHabits.map(hh => { const v = log.checked ? log.checked[hh.id] : undefined; const dc = v===1?"d1":(v===0.5?"d05":(v===0?"d0":"")); return `<span class="hm-dot ${dc}"></span>`; }).join("")}</div>
      </div>
      <div class="office-donut-wrap v41-tap" onclick="event.stopPropagation();openOfficeQuickPopup3D('${o.id}')" title="اضغط لفتح نافذة المكتب 3D">
        <svg viewBox="0 0 52 52">
          <circle cx="26" cy="26" r="21" fill="none" stroke="var(--border)" stroke-width="4.5"/>
          <circle cx="26" cy="26" r="21" fill="none" stroke="${dCol}" stroke-width="4.5" stroke-linecap="round"
            stroke-dasharray="${dCirc.toFixed(1)}" stroke-dashoffset="${(dCirc*(1-pctC)).toFixed(1)}"/>
        </svg>
        <span class="office-donut-txt">${scoreText}</span>
      </div>
    </div>
    <div class="office-body">
      ${showShield ? `<div class="shield-box">🛡️ <b>درع الطوارئ:</b> ${escHtml(o.shield)}</div>` : `<div class="small-note" style="margin-bottom:6px;">⏰ الإشارة: ${escHtml(o.cue)}</div>`}
      ${oRuleTip ? `<div class="office-rule-tip v41-tap" onclick="STATE.rulesOfficeFilter='${o.id}';STATE.tab='rules';STATE.rulesSubTab='rules';syncTopbar();render()" title="افتح شجرة قواعد هذا المكتب">⚖️ <b>قاعدة اليوم:</b> ${escHtml(oRuleTip.text)} <span style="color:var(--blue);font-weight:900;">↖</span></div>` : ""}
      <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:9px;">
        <button class="btn xs green" onclick="completeAllOfficeHabits('${o.id}')">✓ الكل</button>
        <button class="btn xs" onclick="completeCoreOfficeHabits('${o.id}')">★ الأساسيات</button>
        <button class="btn xs blue" onclick="openFocusTimerModal('${o.id}')">⏱️ تركيز</button>
        <button class="btn xs secondary" onclick="toggleOfficeShieldLocal('${o.id}')">🛡️ الدرع</button>
        <button class="btn xs secondary" onclick="clearOfficeHabitsForDay('${o.id}')">↺ مسح</button>
      </div>
      ${oHabits.map(h => {
        const hv = log.checked ? log.checked[h.id] : undefined;
        const hCls = hv===1?"st-done":(hv===0.5?"st-half":(hv===0?"st-miss":""));
        return `<div class="habit-row ${hCls}" data-no-tab-swipe="1" data-oid="${o.id}" data-hid="${h.id}" data-hval="${hv===undefined?'':hv}">
          <div class="habit-top">
            <div class="habit-name">${escHtml(h.name)} <span class="badge muted">${escHtml(h.tier)} • ${escHtml(h.nature)}</span></div>
            <div class="habit-w">${fmtPct(h.weight,0)}</div>
          </div>
          <div class="habit-btns">
            <button class="hbtn v1 ${hv===1?'active':''}" onclick="setHabitState('${o.id}','${h.id}',1)">✓ تم (${fmtPct(h.weight,0)})</button>
            <button class="hbtn v05 ${hv===0.5?'active':''}" onclick="setHabitState('${o.id}','${h.id}',0.5)">½ نصف (${fmtPct(h.weight*0.5,0)})</button>
            <button class="hbtn v0 ${hv===0?'active':''}" onclick="setHabitState('${o.id}','${h.id}',0)">✕ لم يتم</button>
          </div>
        </div>`;
      }).join("")}
      <div class="divider"></div>
      <div class="small-note" style="margin-bottom:6px;">أو إدخال مباشر سريع لإجمالي المكتب:</div>
      <div class="chips">
        ${[0, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(v => `
          <button class="chip ${score===v?'active':''}" onclick="setOfficeDirectScore('${o.id}',${v})">${Math.round(v*100)}%</button>
        `).join("")}
        <button class="chip ${score==='exempt'?'active':''}" onclick="setOfficeDirectScore('${o.id}','exempt')">معفى</button>
        <button class="chip" onclick="setOfficeDirectScore('${o.id}','clear')">مسح</button>
      </div>
    </div>
  </div>`;
}

function toggleOfficeAccordion(officeId) {
  if (STATE.expandAllOffices) {
    STATE.expandAllOffices = false;
    STATE.openOfficeId = officeId;
    render();
    return;
  }
  const prevId = STATE.openOfficeId;
  const nextId = (prevId === officeId) ? null : officeId;
  STATE.openOfficeId = nextId;
  const prevEl = prevId ? document.getElementById("officeCard_" + prevId) : null;
  const curEl = document.getElementById("officeCard_" + officeId);
  if (curEl) {
    if (prevEl && prevEl !== curEl) prevEl.classList.remove("open");
    curEl.classList.toggle("open", nextId === officeId);
    hapticTap("light");
    return;
  }
  render();
}

function patchHabitOfficeCard(officeId) {
  if (STATE.tab !== "habits" || STATE.habitFilter !== "all") {
    render();
    return;
  }
  const cardEl = document.getElementById("officeCard_" + officeId);
  const o = DB.offices.find(x => x.id === officeId);
  if (!cardEl || !o) {
    render();
    return;
  }
  const ds = STATE.selectedDate;
  const defSeason = (DB.lists && DB.lists.seasons && DB.lists.seasons[0]) || "عادي";
  const log = DB.habitLogs[ds] || { scores: {}, checked: {}, note: "", season: defSeason };
  const A = computeAnalytics(STATE.metricMode, "all");
  const st = A.officeStats.find(x => x.id === officeId);

  const tmp = document.createElement("div");
  tmp.innerHTML = renderOfficeCardHTML(o, st, log, ds);
  if (tmp.firstElementChild) {
    cardEl.replaceWith(tmp.firstElementChild);
  }

  const sumBadge = document.getElementById("habitsDaySummaryBadge");
  if (sumBadge) {
    const dayW = getDayHabitsWeighted(ds, false);
    const dayC = getDayHabitsWeighted(ds, true);
    sumBadge.className = "badge v41-tap " + (dayW >= (DB.settings.officeTarget || 0.85) ? "green" : "amber");
    sumBadge.textContent = `فعلي: ${fmtPct(dayW, 0)} | منضبط: ${fmtPct(dayC, 0)} ↖`;
  }
  const hTargetP = DB.settings.officeTarget || 0.85;
  const actP = getActiveOffices();
  const doneP = actP.filter(x => log.scores && log.scores[x.id] !== undefined).length;
  const lowP = actP.filter(x => log.scores && typeof log.scores[x.id] === "number" && log.scores[x.id] < hTargetP).length;
  const pTxt = document.getElementById("habitsProgressTxt");
  if (pTxt) pTxt.innerHTML = `تم تسجيل <b>${doneP}</b> من <b>${actP.length}</b> مكتباً نشطاً`;
  const pFill = document.getElementById("habitsProgressFill");
  if (pFill) pFill.style.width = (actP.length ? Math.round((doneP / actP.length) * 100) : 0) + "%";
  const fTodo = document.getElementById("habFiltTodo");
  if (fTodo) fTodo.textContent = `المتبقي (${actP.length - doneP})`;
  const fLow = document.getElementById("habFiltLow");
  if (fLow) fLow.textContent = `دون الهدف (${lowP})`;
  if (false) {
  }
  const exBadge = document.getElementById("habitsExemptBadge");
  if (exBadge) {
    const exCnt = getMonthlyExemptCount(ds);
    const exMax = DB.settings.monthlyExemptQuota || 2;
    exBadge.className = "badge " + (exCnt > exMax ? "red" : "muted");
    exBadge.textContent = `إعفاء الشهر: ${exCnt}/${exMax}`;
  }
  try { updateTopProgressBar(); } catch (e) {}
  try { renderV24HeaderExtras(); } catch (e) {}
}

function renderHabits() {
  const A = computeAnalytics(STATE.metricMode, "all");
  const ds = STATE.selectedDate;
  const defSeason = (DB.lists && DB.lists.seasons && DB.lists.seasons[0]) || "عادي";
  const log = DB.habitLogs[ds] || { scores: {}, checked: {}, note: "", season: defSeason };
  const statsById = {};
  A.officeStats.forEach(o => statsById[o.id] = o);

  const dayWeighted = getDayHabitsWeighted(ds, false);
  const dayCapped = getDayHabitsWeighted(ds, true);

  const hTarget = DB.settings.officeTarget || 0.85;
  const activeOffs = getActiveOffices();
  const doneOffCount = activeOffs.filter(o => log.scores && log.scores[o.id] !== undefined).length;
  const todoCount = activeOffs.length - doneOffCount;
  const lowCount = activeOffs.filter(o => log.scores && typeof log.scores[o.id] === "number" && log.scores[o.id] < hTarget).length;
  const progPct = activeOffs.length ? Math.round((doneOffCount / activeOffs.length) * 100) : 0;

  let html = `<div class="card">
    <div class="card-head" style="margin-bottom:6px;">
      <h3 class="card-title">✅ عادات ${getArDay(ds)} ${shortDate(ds)}</h3>
      <button type="button" id="habitsDaySummaryBadge" class="badge v41-tap ${dayWeighted>=hTarget?'green':'amber'}" style="border:none;font-family:inherit;" onclick="openEndOfDaySummaryModal()" title="اضغط لفتح الملخص التفاعلي 3D">فعلي: ${fmtPct(dayWeighted,0)} | منضبط: ${fmtPct(dayCapped,0)} ↖</button>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--muted);margin-bottom:4px;">
      <span id="habitsProgressTxt">تم تسجيل <b>${doneOffCount}</b> من <b>${activeOffs.length}</b> مكتباً نشطاً</span>
      <span id="habitsExemptBadge" class="badge ${getMonthlyExemptCount(ds)>(DB.settings.monthlyExemptQuota||2)?'red':'muted'}">إعفاء الشهر: ${getMonthlyExemptCount(ds)}/${DB.settings.monthlyExemptQuota||2}</span>
    </div>
    <div class="prog-wrap" style="margin-bottom:10px;"><div id="habitsProgressFill" class="prog-fill" style="width:${progPct}%;"></div></div>
    <div class="v44-toolbar-2col">
      <button class="btn sm green" onclick="openSpeedCheckinModal()">⚡ تسجيل سريع (30ث)</button>
      <button class="btn sm blue" onclick="completeAllCoreHabitsForDay()">★ إتمام الأساسيات</button>
    </div>
    <div class="v44-util-row">
      <div class="v44-util-grp">
        <button class="btn xs secondary" onclick="copyPreviousDayHabits()">📋 نسخ أمس</button>
        <button class="btn xs secondary" onclick="toggleExpandAllOffices()">${STATE.expandAllOffices ? '🔼 طي الكل' : '🔽 فتح الكل'}</button>
      </div>
      <button class="btn xs v44-danger-ghost" onclick="clearCurrentDayHabits()">🗑️ تصفير اليوم</button>
    </div>
    <div class="seg" style="margin-bottom:8px;">
      <button id="habFiltAll" class="${STATE.habitFilter==='all'?'active':''}" onclick="STATE.habitFilter='all';render()">الكل (${DB.offices.length})</button>
      <button id="habFiltTodo" class="${STATE.habitFilter==='todo'?'active':''}" onclick="STATE.habitFilter='todo';render()">المتبقي (${todoCount})</button>
      <button id="habFiltLow" class="${STATE.habitFilter==='low'?'active':''}" onclick="STATE.habitFilter='low';render()">دون الهدف (${lowCount})</button>
    </div>
    <div class="seg">
      <button type="button" class="${(STATE.habitsViewMode||'cards')==='cards'?'active':''}" onclick="STATE.habitsViewMode='cards';render()">📋 عرض تفصيلي</button>
      <button type="button" class="${STATE.habitsViewMode==='grid'?'active':''}" onclick="STATE.habitsViewMode='grid';render()">🧩 شبكة 3D سريعة</button>
    </div>
  </div>`;

  const visibleOffices = DB.offices.filter(o => {
    const sc = log.scores ? log.scores[o.id] : undefined;
    if (STATE.habitFilter === "todo") return o.status === "نشط" && sc === undefined;
    if (STATE.habitFilter === "low") return o.status === "نشط" && typeof sc === "number" && sc < hTarget;
    return true;
  });

  if (!visibleOffices.length) {
    html += `<div class="card" style="text-align:center;padding:18px 12px;">
      <div style="font-size:26px;margin-bottom:4px;">🌟</div>
      <div style="font-weight:900;color:var(--green);margin-bottom:6px;">${STATE.habitFilter==='todo' ? 'أتممت تسجيل جميع المكاتب لهذا اليوم!' : 'جميع المكاتب المسجّلة حققت الهدف اليوم!'}</div>
      <button type="button" class="btn sm blue" onclick="switchTab('tasks')">🎯 الانتقال إلى مهام اليوم ◀</button>
    </div>`;
  }

  if (STATE.habitsViewMode === "grid" && visibleOffices.length) {
    html += `<div class="v46-office-matrix">
      ${visibleOffices.map(o => {
        const st = statsById[o.id];
        const sc = log.scores ? log.scores[o.id] : undefined;
        const isNum = typeof sc === "number";
        const pctC = isNum ? Math.max(0, Math.min(1, sc)) : 0;
        const scTxt = sc === "exempt" ? "معفى" : (isNum ? fmtPct(sc, 0) : "—");
        const col = sc === "exempt" ? "#60A5FA" : (!isNum ? "var(--border)" : (sc >= 1 ? "#15803D" : (sc >= hTarget ? "#059669" : (sc >= 0.5 ? "#D97706" : "#DC2626"))));
        const circ = 2 * Math.PI * 19;
        return `<div class="v46-om-tile v41-tap ${isNum && sc>=hTarget?'ok':(st&&st.neverMissTwice&&sc===undefined?'warn':'')}" onclick="openOfficeQuickPopup3D('${o.id}')">
          <div class="v46-om-top">
            <span class="v46-om-ico">${escHtml(o.icon||'📌')}</span>
            <div class="v46-om-ring">
              <svg viewBox="0 0 46 46">
                <circle cx="23" cy="23" r="19" fill="none" stroke="var(--border)" stroke-width="4"/>
                <circle cx="23" cy="23" r="19" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${(circ*(1-pctC)).toFixed(1)}"/>
              </svg>
              <span>${scTxt}</span>
            </div>
          </div>
          <div class="v46-om-name">${escHtml(o.name.replace('مكتب ',''))}</div>
          <div class="v46-om-meta">وزن ${fmtPct(o.weight,0)} • 🔥 ${st?st.oStreak:0}ي</div>
          <div class="v46-om-quick" onclick="event.stopPropagation()">
            <button type="button" class="v46-om-qbtn ${sc===1?'active':''}" onclick="setOfficeDirectScore('${o.id}',1);render()">100%</button>
            <button type="button" class="v46-om-qbtn ${sc===0.5?'active':''}" onclick="setOfficeDirectScore('${o.id}',0.5);render()">50%</button>
            <button type="button" class="v46-om-qbtn" onclick="STATE.habitsViewMode='cards';STATE.openOfficeId='${o.id}';render()">تفصيل</button>
          </div>
        </div>`;
      }).join("")}
    </div>`;
  } else {
    html += `<div class="v46-grid-adaptive">`;
    visibleOffices.forEach(o => {
      html += renderOfficeCardHTML(o, statsById[o.id], log, ds);
    });
    html += `</div>`;
  }

  const seasons = DB.lists.seasons || ["عادي"];
  html += `<div class="card">
    <div class="card-head"><h3 class="card-title">📝 سياق اليوم والدرس المستفاد</h3></div>
    <label class="flbl">الموسم / السياق</label>
    <div class="chips" style="margin-bottom:10px;">
      ${seasons.map((s, idx) => `<button class="chip ${(log.season||defSeason)===s?'active':''}" onclick="setDayMeta('season',DB.lists.seasons[${idx}]);render()">${escHtml(s)}</button>`).join("")}
    </div>
    <label class="flbl">ملاحظة اليوم / درس الأسبوع</label>
    <textarea placeholder="اكتب درس اليوم أو سبب التميز أو العائق..." oninput="setDayMeta('note', this.value)">${escHtml(log.note || "")}</textarea>
  </div>`;

  return html;
}

// =========================================================================
// 7. RENDER: TAB 3 — TASKS
// =========================================================================
function openPicker(slotIdx) {
  STATE.pickerSlotIdx = slotIdx;
  const countEl = document.getElementById("pickerCount");
  if (countEl) countEl.textContent = DB.habits.length;
  const pickerModal = document.getElementById("pickerModal");
  if (pickerModal) {
    const headTitle = pickerModal.querySelector(".card-title");
    if (headTitle) {
      headTitle.innerHTML = `<span class="v30-modal-head-wrap"><span class="v30-3d-badge" aria-hidden="true">🎯</span><span>اختر مهمة من العادات (<span id="pickerCount">${DB.habits.length}</span>)</span></span>`;
    }
    const searchEl = document.getElementById("pickerSearch");
    if (searchEl) searchEl.value = "";
    renderPickerList();
    pickerModal.classList.add("show");
    document.body.classList.add("v43-modal-open");
    const sheet = pickerModal.querySelector(".modal-sheet");
    if (sheet) {
      if (!sheet.querySelector(".v30-sym-bar") && searchEl) {
        const sym = document.createElement("div");
        sym.className = "v30-sym-bar";
        sym.setAttribute("aria-hidden", "true");
        sym.innerHTML = `<span class="v30-sym-wing"></span><span class="v30-sym-diamond"></span><span class="v30-sym-wing"></span>`;
        searchEl.parentNode.insertBefore(sym, searchEl);
      }
      sheet.scrollTop = 0;
      attachModalScrollTracker(sheet);
    }
  }
}

function closePicker() {
  const m = document.getElementById("pickerModal");
  if (m) m.classList.remove("show");
  syncModalBodyLockV43();
}

function renderPickerList() {
  const q = (document.getElementById("pickerSearch").value || "").trim().toLowerCase();
  const officeMap = {};
  DB.offices.forEach(o => officeMap[o.id] = o.name);
  const filtered = DB.habits.filter(h => {
    const on = (officeMap[h.officeId] || "").toLowerCase();
    return !q || h.name.toLowerCase().includes(q) || on.includes(q);
  });
  document.getElementById("pickerList").innerHTML = filtered.map(h => `
    <div class="list-item" onclick="selectPickedHabitById('${h.id}')">
      <div style="font-weight:700;font-size:13px;">${escHtml(h.name)}</div>
      <div class="small-note">${escHtml(officeMap[h.officeId] || "")} • وزن ${fmtPct(h.weight,0)} • ${escHtml(h.tier)}</div>
    </div>
  `).join("") || `<div class="small-note">لا توجد نتائج مطابقة.</div>`;
}

function selectPickedHabitById(habitId) {
  const h = DB.habits.find(x => x.id === habitId);
  if (h && STATE.pickerSlotIdx !== null) {
    setTaskField(STATE.pickerSlotIdx, "name", h.name);
  }
  closePicker();
}

function renderTasks() {
  const ds = STATE.selectedDate;
  const maxT = getMaxTasks();
  const tlog = ensureTaskLog(ds);
  const A = computeAnalytics("actual", "all");
  const dayAvg = getDayTasksScore(ds, false);

  const activeSlots = tlog.tasks.slice(0, maxT);
  const names = activeSlots.map(t => (t.name || "").trim()).filter(Boolean);
  const hasDup = new Set(names).size !== names.length;
  const needsBlocker = (dayAvg !== null && dayAvg < 0.75 && !tlog.blocker);
  const masteredChosen = names.some(n => {
    const off = findOfficeForTaskName(n);
    if (!off) return false;
    const st = A.officeStats.find(x => x.id === off.id);
    return st && st.avg >= 0.98 && st.a7 >= 1.0;
  });

  let coachMsg = `✓ تركيز سليم ومتوازن (${names.length}/${maxT} مهام)`, coachCls = "green";
  if (!names.length) { coachMsg = `⏳ اختر حتى ${maxT} مهام لليوم`; coachCls = "muted"; }
  else if (hasDup) { coachMsg = "⚠ تنبيه: لديك مهمة مكررة في نفس اليوم"; coachCls = "red"; }
  else if (needsBlocker) { coachMsg = "⚠ الإنجاز دون 75% — حدّد سبب التعثر أدناه"; coachCls = "red"; }
  else if (masteredChosen) { coachMsg = "💡 اخترت مهمة من مكتب متقن (≥98%) — وجّه تركيزك لمكتب أضعف"; coachCls = "amber"; }

  const energies = DB.lists.energies || ["عالي","متوسط","منخفض"];
  const blockers = DB.lists.blockers || ["إنجاز ممتاز بلا عائق"];

  let html = `<div class="card">
    <div class="card-head" style="margin-bottom:6px;">
      <h3 class="card-title">🎯 مهام ${getArDay(ds)} ${shortDate(ds)} <span class="badge muted">بحد أقصى ${maxT}</span></h3>
      <button type="button" class="badge v41-tap ${dayAvg>=0.8?'green':(dayAvg!==null?'amber':'muted')}" style="border:none;font-family:inherit;" onclick="openEndOfDaySummaryModal()" title="اضغط لفتح الملخص التفاعلي 3D">${dayAvg!==null ? fmtPct(dayAvg,0) : '⏳ لم يُقيّم'} ↖</button>
    </div>
    <div style="margin-bottom:9px;"><button type="button" class="badge v41-tap ${coachCls}" style="border:none;font-family:inherit;font-size:11.8px;padding:6px 11px;" onclick="${!names.length ? 'openPicker(0)' : (needsBlocker ? "document.getElementById('tasksContextAnchor')&&document.getElementById('tasksContextAnchor').scrollIntoView({behavior:'smooth'})" : "openEndOfDaySummaryModal()")}">${coachMsg} ↖</button></div>
    <div class="v44-toolbar-2col" style="margin-bottom:11px;">
      <button class="btn xs blue" onclick="openTaskBacklogModal()">📥 الوارد (${(DB.taskBacklog||[]).length})</button>
      <button class="btn xs green" onclick="completeRemainingTasksForDay()">✓ إتمام الباقي 100%</button>
      <button class="btn xs secondary" onclick="openTaskTemplatesModal()">📋 القوالب الجاهزة</button>
      <button class="btn xs secondary" onclick="rolloverIncompleteTasks()">↪️ ترحيل غير المكتمل للغد</button>
    </div>
    ${Array.from({length: maxT}, (_, i) => {
      const t = tlog.tasks[i];
      const linkedOffice = findOfficeForTaskName(t.name);
      return `<div class="task-slot">
        <div class="task-slot-head">
          <span style="font-weight:800;font-size:12.5px;">المهمة ${i+1} ${i===0?'(الأساسية)':''} ${(t.rolloverCount||0)>=3 ? `<span class="badge red">⚠ رُحّلت ${t.rolloverCount}×</span>` : ((t.rolloverCount||0)>0 ? `<span class="badge amber">↪️ ${t.rolloverCount}×</span>` : '')}</span>
          <div style="display:flex;gap:5px;align-items:center;">
            ${linkedOffice ? `<button type="button" class="badge blue" style="border:none;cursor:pointer;font-family:inherit;" onclick="STATE.openOfficeId='${linkedOffice.id}';switchTab('habits')" title="افتح المكتب في العادات">${escHtml(linkedOffice.icon||'📌')} ${escHtml(linkedOffice.name)} ◀</button>` : `<span class="badge muted">مهمة حرة</span>`}
            ${t.name ? `<button class="btn xs blue" onclick="startFocusForTask(${i})" title="ابدأ مؤقت التركيز لهذه المهمة">⏱️</button>` : ""}
          </div>
        </div>
        <div class="row-flex" style="margin-bottom:7px;">
          <input type="text" value="${escHtml(t.name||'')}" placeholder="اكتب المهمة أو اختر من القائمة..." onchange="setTaskField(${i},'name',this.value)" style="flex:3;">
          <button class="btn sm secondary" style="flex:1;" onclick="openPicker(${i})">قائمة ▾</button>
        </div>
        <div class="chips">
          ${[0, 0.25, 0.5, 0.75, 1, 1.25].map(p => `
            <button class="chip ${p>=0.75?'green':(p<0.5?'red':'')} ${t.pct===p?'active':''}" onclick="setTaskField(${i},'pct',${p})">${Math.round(p*100)}%</button>
          `).join("")}
          <button class="chip" onclick="setTaskField(${i},'pct',null)">مسح</button>
        </div>
        ${t.name ? (() => {
          const subs = t.subtasks || [];
          const showInp = subs.length > 0 || STATE.openSubtaskSlot === i;
          return showInp ? `
            <div class="subtask-box">
              ${subs.map((st, sIdx) => `
                <div class="subtask-row">
                  <label style="display:flex;align-items:center;gap:6px;cursor:pointer;flex:1;">
                    <input type="checkbox" ${st.done?'checked':''} onchange="toggleTaskSubtask(${i},${sIdx})" style="width:15px;height:15px;accent-color:var(--green);">
                    <span style="${st.done?'text-decoration:line-through;color:var(--muted);':''}">${escHtml(st.text)}</span>
                  </label>
                  <button class="btn xs secondary" onclick="deleteTaskSubtask(${i},${sIdx})" style="padding:1px 6px;">✕</button>
                </div>
              `).join("")}
              <div class="row-flex" style="margin-top:4px;">
                <input type="text" id="subInp_${i}" placeholder="+ خطوة فرعية مصغّرة..." style="flex:3;padding:5px 8px;font-size:11.5px;">
                <button class="btn xs secondary" style="flex:1;" onclick="addTaskSubtask(${i})">+ خطوة</button>
              </div>
            </div>` : `<button type="button" class="v44-sub-toggle" onclick="STATE.openSubtaskSlot=${i};render()">+ تقسيم لخطوات فرعية</button>`;
        })() : ""}
      </div>`;
    }).join("")}
    <div class="divider"></div>
    <div id="tasksContextAnchor" class="v44-sec-head"><span>🧭 ظروف وتقييم اليوم</span>${needsBlocker ? '<span class="badge red">اختر سبب التعثر</span>' : ''}</div>
    <label class="flbl">⚡ مستوى الطاقة</label>
    <div class="chips" style="margin-bottom:10px;">
      ${energies.map((e, idx) => `<button class="chip ${idx===0?'green':(idx===energies.length-1?'red':'')} ${tlog.energy===e?'active':''}" onclick="setTaskMeta('energy',DB.lists.energies[${idx}])">${escHtml(e)}</button>`).join("")}
    </div>
    <label class="flbl">🧱 سبب التعثر / الملاحظة</label>
    <div class="chips">
      ${blockers.map((b, idx) => `<button class="chip ${tlog.blocker===b?'active':''}" onclick="setTaskMeta('blocker',DB.lists.blockers[${idx}])">${escHtml(b)}</button>`).join("")}
    </div>
  </div>`;

  const q = (STATE.taskHistoryQuery || "").trim().toLowerCase();
  const recentDates = Object.keys(DB.taskLogs).sort().reverse().filter(d => {
    if (!q) return true;
    const tl = DB.taskLogs[d];
    return d.includes(q) || (tl.blocker||"").toLowerCase().includes(q) || (tl.tasks||[]).some(t => (t.name||"").toLowerCase().includes(q));
  }).slice(0, 15);

  html += `<div class="card">
    <div class="card-head">
      <h3 class="card-title">📜 سجل المهام السابق</h3>
      <span class="badge muted">${Object.keys(DB.taskLogs).length} يوماً</span>
    </div>
    <input type="text" id="srchTaskHist" placeholder="🔍 ابحث في السجل..." value="${escHtml(STATE.taskHistoryQuery)}" oninput="STATE.taskHistoryQuery=this.value;renderKeepFocus('srchTaskHist')" style="margin-bottom:8px;">
    ${recentDates.map(d => {
      const tl = DB.taskLogs[d];
      const sc = getDayTasksScore(d, false);
      const tnames = (tl.tasks||[]).map(t => shortHabitName(t.name)).filter(Boolean).join(" • ");
      return `<div class="list-item" onclick="setSelectedDate('${d}')">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <b>${getArDay(d)} ${d}</b>
          <span class="badge ${sc>=0.8?'green':(sc!==null?'amber':'muted')}">${sc!==null?fmtPct(sc,0):'مخطط'}</span>
        </div>
        <div class="small-note" style="margin-top:3px;">${escHtml(tnames || "—")}</div>
      </div>`;
    }).join("")}
  </div>`;

  return html;
}

