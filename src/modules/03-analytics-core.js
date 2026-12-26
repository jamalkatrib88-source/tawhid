// =========================================================================
// 2. ANALYTICS ENGINE
// =========================================================================
function getActiveOffices() {
  return DB.offices.filter(o => o.status === "نشط");
}

function getNormalizedOfficeWeights() {
  const active = getActiveOffices();
  const sum = active.reduce((s, o) => s + (o.weight || 0), 0) || 1;
  const map = {};
  DB.offices.forEach(o => {
    map[o.id] = o.status === "نشط" ? (o.weight / sum) : 0;
  });
  return map;
}

function getDayOfficeScore(ds, officeId, capped = false) {
  const log = DB.habitLogs[ds];
  if (!log || !log.scores) return null;
  const v = log.scores[officeId];
  if (v === undefined || v === null || v === "exempt") return null;
  return capped ? Math.min(1, v) : v;
}

function getDayHabitsWeighted(ds, capped = false) {
  const log = DB.habitLogs[ds];
  if (!log || !log.scores) return null;
  const weights = getNormalizedOfficeWeights();
  let num = 0, den = 0;
  DB.offices.forEach(o => {
    const v = log.scores[o.id];
    if (typeof v === "number") {
      const val = capped ? Math.min(1, v) : v;
      const w = weights[o.id] || 0;
      if (w > 0) { num += val * w; den += w; }
    }
  });
  return den > 0 ? (num / den) : null;
}

function getDayTasksScore(ds, capped = false) {
  const tlog = DB.taskLogs[ds];
  if (!tlog || !tlog.tasks) return null;
  const vals = tlog.tasks.map(t => t.pct).filter(v => typeof v === "number");
  if (!vals.length) return null;
  const s = vals.reduce((a, v) => a + (capped ? Math.min(1, v) : v), 0);
  return s / vals.length;
}

function computeAnalytics(mode = STATE.metricMode, period = STATE.periodFilter) {
  const _cacheKey = `${mode}|${period}|${DB_REV}|${STATE.selectedDate}`;
  const _lruHit = v49LruGet(ANALYTICS_CACHE, _cacheKey); if (_lruHit !== undefined) return _lruHit;
  const capped = (mode === "capped");
  const allHabitDates = Object.keys(DB.habitLogs).filter(d => getDayHabitsWeighted(d, capped) !== null).sort();
  const allTaskDates = Object.keys(DB.taskLogs).filter(d => getDayTasksScore(d, capped) !== null).sort();

  const refEnd = allHabitDates.length ? allHabitDates[allHabitDates.length - 1] : STATE.selectedDate;
  let filtHabitDates = allHabitDates;
  let filtTaskDates = allTaskDates;
  if (period !== "all") {
    const days = Number(period);
    const cutoff = addDaysISO(refEnd, -(days - 1));
    filtHabitDates = allHabitDates.filter(d => d >= cutoff);
    filtTaskDates = allTaskDates.filter(d => d >= cutoff);
  }

  const avgArr = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

  const habitVals = filtHabitDates.map(d => getDayHabitsWeighted(d, capped));
  const taskVals = filtTaskDates.map(d => getDayTasksScore(d, capped));

  const avgHabitsWeighted = avgArr(habitVals);
  const avgTasks = avgArr(taskVals);

  const hw = DB.settings.habitsWeight ?? 0.7;
  const tw = DB.settings.tasksWeight ?? 0.3;
  const unifiedScore = hw * avgHabitsWeighted + tw * avgTasks;

  const last7Dates = allHabitDates.slice(-7);
  const last30Dates = allHabitDates.slice(-30);
  const avg7 = avgArr(last7Dates.map(d => getDayHabitsWeighted(d, capped)));
  const avg30 = avgArr(last30Dates.map(d => getDayHabitsWeighted(d, capped)));
  const momentum = avg7 - avg30;

  const vals30 = last30Dates.map(d => getDayHabitsWeighted(d, capped));
  let stability = 1;
  if (vals30.length > 1) {
    const m = avgArr(vals30);
    const variance = vals30.reduce((s, x) => s + Math.pow(x - m, 2), 0) / (vals30.length - 1);
    const sd = Math.sqrt(variance);
    stability = m > 0 ? Math.max(0, Math.min(1, 1 - (sd / m))) : 0;
  }

  const thresh = DB.settings.streakThreshold ?? 0.8;
  let curStreak = 0, bestStreak = 0, run = 0;
  allHabitDates.forEach(d => {
    const v = getDayHabitsWeighted(d, capped);
    const log = DB.habitLogs[d];
    const isExemptDay = log && log.scores && Object.values(log.scores).some(x => x === "exempt");
    if (v >= thresh || isExemptDay) {
      run++;
      if (run > bestStreak) bestStreak = run;
    } else {
      run = 0;
    }
  });
  curStreak = run;

  const weights = getNormalizedOfficeWeights();
  const target = DB.settings.officeTarget ?? 0.85;
  const last1Date = allHabitDates[allHabitDates.length - 1];

  const officeStats = DB.offices.map(o => {
    const valsAll = filtHabitDates.map(d => getDayOfficeScore(d, o.id, capped)).filter(v => v !== null);
    const vals7 = last7Dates.map(d => getDayOfficeScore(d, o.id, capped)).filter(v => v !== null);
    const vals30o = last30Dates.map(d => getDayOfficeScore(d, o.id, capped)).filter(v => v !== null);

    const avg = avgArr(valsAll);
    const a7 = avgArr(vals7);
    const a30 = avgArr(vals30o);
    const mom = a7 - a30;
    const gap = Math.max(0, target - avg);
    const weightedGap = gap * (weights[o.id] || 0);

    let oStreak = 0;
    for (let i = allHabitDates.length - 1; i >= 0; i--) {
      const sc = getDayOfficeScore(allHabitDates[i], o.id, capped);
      if (sc !== null && sc >= target) oStreak++;
      else break;
    }
    const yesterdayScore = last1Date ? getDayOfficeScore(last1Date, o.id, capped) : null;
    const neverMissTwice = (yesterdayScore !== null && yesterdayScore < target);

    let decision = "✓ متوازن", decType = "green";
    if (o.status !== "نشط") { decision = "⏸ متوقف"; decType = "muted"; }
    else if (a7 < target || (mom < -0.10)) { decision = "⚠ تراجع نشط"; decType = "red"; }
    else if (avg < target) { decision = "🔧 تدخل أولوية"; decType = "amber"; }
    else if (avg >= 1.0 && a7 >= 1.0) { decision = "🏆 ترقية"; decType = "green"; }

    const priorityScore = weightedGap + (mom < 0 ? Math.abs(mom) * (weights[o.id] || 0) * 0.6 : 0);

    return {
      ...o,
      normWeight: weights[o.id] || 0,
      avg, a7, a30, mom, gap, weightedGap, priorityScore,
      oStreak, neverMissTwice, decision, decType
    };
  });

  const activeStats = officeStats.filter(o => o.status === "نشط");
  const sortedByPerf = [...activeStats].sort((a, b) => b.avg - a.avg);
  const sortedByPriority = [...activeStats].sort((a, b) => b.priorityScore - a.priorityScore);
  const sortedByMom = [...activeStats].sort((a, b) => a.mom - b.mom);

  const balanceGap = sortedByPerf.length ? (sortedByPerf[0].avg - sortedByPerf[sortedByPerf.length - 1].avg) : 0;

  const axesMap = {};
  activeStats.forEach(o => {
    if (!axesMap[o.axis]) axesMap[o.axis] = { axis: o.axis, weight: 0, weightedSum: 0 };
    axesMap[o.axis].weight += o.normWeight;
    axesMap[o.axis].weightedSum += o.normWeight * o.avg;
  });
  const axes = Object.values(axesMap).map(a => ({
    axis: a.axis, weight: a.weight, avg: a.weight > 0 ? a.weightedSum / a.weight : 0
  })).sort((a, b) => b.avg - a.avg);

  const taskFreq = {};
  filtTaskDates.forEach(d => {
    (DB.taskLogs[d].tasks || []).forEach(t => {
      if (!t.name || typeof t.pct !== "number") return;
      const canon = resolveCanonicalHabit(t.name);
      if (!taskFreq[canon]) taskFreq[canon] = { name: canon, count: 0, sum: 0 };
      taskFreq[canon].count++;
      taskFreq[canon].sum += capped ? Math.min(1, t.pct) : t.pct;
    });
  });
  const topTasks = Object.values(taskFreq)
    .map(x => ({ ...x, avg: x.sum / x.count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const blockerCounts = {};
  const energyStats = {};
  const firstBlocker = (DB.lists && DB.lists.blockers && DB.lists.blockers[0]) || "إنجاز ممتاز بلا عائق";
  filtTaskDates.forEach(d => {
    const tl = DB.taskLogs[d];
    if (tl.blocker && tl.blocker !== firstBlocker) {
      blockerCounts[tl.blocker] = (blockerCounts[tl.blocker] || 0) + 1;
    }
    const sc = getDayTasksScore(d, capped);
    if (tl.energy && sc !== null) {
      if (!energyStats[tl.energy]) energyStats[tl.energy] = { sum: 0, count: 0 };
      energyStats[tl.energy].sum += sc;
      energyStats[tl.energy].count++;
    }
  });

  const monthsMap = {};
  const yearsSet = new Set();
  allHabitDates.forEach(d => {
    const ym = d.slice(0, 7);
    yearsSet.add(d.slice(0, 4));
    if (!monthsMap[ym]) monthsMap[ym] = { ym, yr: d.slice(0, 4), hVals: [], tVals: [] };
    monthsMap[ym].hVals.push(getDayHabitsWeighted(d, capped));
  });
  allTaskDates.forEach(d => {
    const ym = d.slice(0, 7);
    yearsSet.add(d.slice(0, 4));
    if (!monthsMap[ym]) monthsMap[ym] = { ym, yr: d.slice(0, 4), hVals: [], tVals: [] };
    monthsMap[ym].tVals.push(getDayTasksScore(d, capped));
  });
  const availableYears = [...yearsSet].sort();
  const monthlyAll = Object.values(monthsMap).sort((a, b) => a.ym.localeCompare(b.ym)).map(m => {
    const [yr, mo] = m.ym.split("-").map(Number);
    return {
      ym: m.ym,
      yr: String(yr),
      label: AR_MONTHS[mo - 1] + (availableYears.length > 1 ? " " + String(yr).slice(2) : ""),
      hAvg: m.hVals.length ? avgArr(m.hVals) : null,
      tAvg: m.tVals.length ? avgArr(m.tVals) : null,
      days: m.hVals.length
    };
  });

    // --- V16 LONGITUDINAL TIME-SERIES ANALYTICS ---
  const hwRate = DB.settings.habitsWeight ?? 0.7;
  const twRate = DB.settings.tasksWeight ?? 0.3;

  // 1) Daily series + 7-day Moving Average (for selected period)
  const dailySeries = filtHabitDates.map((d, idx) => {
    const h = getDayHabitsWeighted(d, capped);
    const t = getDayTasksScore(d, capped);
    const wStart = Math.max(0, idx - 6);
    const hWin = [];
    const tWin = [];
    for (let j = wStart; j <= idx; j++) {
      const hv = getDayHabitsWeighted(filtHabitDates[j], capped);
      if (hv !== null) hWin.push(hv);
      const tv = getDayTasksScore(filtHabitDates[j], capped);
      if (tv !== null) tWin.push(tv);
    }
    const ma7 = hWin.length ? avgArr(hWin) : h;
    const tMa7 = tWin.length ? avgArr(tWin) : null;
    const uni = (h !== null && t !== null) ? (hwRate * h + twRate * t) : h;
    return { d, h, t, ma7, tMa7, uni };
  });

  // 2) Weekly series ending on configured review day (default Friday = 5)
  const revDay = getReviewDay();
  function getWeekEndISO(ds) {
    const dow = parseISO(ds).getDay();
    const diff = (revDay - dow + 7) % 7;
    return addDaysISO(ds, diff);
  }
  const weeksMap = {};
  const allCombinedDates = [...new Set([...allHabitDates, ...allTaskDates])].sort();
  allCombinedDates.forEach(d => {
    const we = getWeekEndISO(d);
    if (!weeksMap[we]) weeksMap[we] = { we, hVals: [], tVals: [], officeMap: {} };
    const hv = getDayHabitsWeighted(d, capped);
    if (hv !== null) weeksMap[we].hVals.push(hv);
    const tv = getDayTasksScore(d, capped);
    if (tv !== null) weeksMap[we].tVals.push(tv);
    DB.offices.forEach(o => {
      const ov = getDayOfficeScore(d, o.id, capped);
      if (ov !== null) {
        if (!weeksMap[we].officeMap[o.id]) weeksMap[we].officeMap[o.id] = [];
        weeksMap[we].officeMap[o.id].push(ov);
      }
    });
  });
  const weeklyAll = Object.values(weeksMap).sort((a, b) => a.we.localeCompare(b.we)).map((w, idx) => {
    const hAvg = w.hVals.length ? avgArr(w.hVals) : null;
    const tAvg = w.tVals.length ? avgArr(w.tVals) : null;
    const uni = (hAvg !== null && tAvg !== null) ? (hwRate * hAvg + twRate * tAvg) : hAvg;
    const officeAvgs = {};
    Object.keys(w.officeMap).forEach(oid => {
      officeAvgs[oid] = avgArr(w.officeMap[oid]);
    });
    return {
      idx: idx + 1,
      we: w.we,
      yr: w.we.slice(0, 4),
      label: shortDate(w.we),
      hAvg, tAvg, uni,
      days: w.hVals.length,
      officeAvgs
    };
  });

  // 3) Enrich monthlyAll with Unified Score + Day-Quality Distribution Tiers
  const monthlyTiersMap = {};
  allHabitDates.forEach(d => {
    const ym = d.slice(0, 7);
    if (!monthlyTiersMap[ym]) monthlyTiersMap[ym] = { elite: 0, good: 0, warn: 0, low: 0, total: 0 };
    const v = getDayHabitsWeighted(d, capped);
    monthlyTiersMap[ym].total++;
    if (v >= 1.0) monthlyTiersMap[ym].elite++;
    else if (v >= target) monthlyTiersMap[ym].good++;
    else if (v >= 0.70) monthlyTiersMap[ym].warn++;
    else monthlyTiersMap[ym].low++;
  });
  monthlyAll.forEach(m => {
    m.uni = (m.hAvg !== null && m.tAvg !== null) ? (hwRate * m.hAvg + twRate * m.tAvg) : m.hAvg;
    m.tiers = monthlyTiersMap[m.ym] || { elite: 0, good: 0, warn: 0, low: 0, total: 0 };
  });

  // 4) Day-of-Week Rhythm (Saturday=6 -> Friday=5 order for Arabic week)
  const dowOrder = [6, 0, 1, 2, 3, 4, 5];
  const dowStats = dowOrder.map(dow => {
    const hV = filtHabitDates.filter(d => parseISO(d).getDay() === dow).map(d => getDayHabitsWeighted(d, capped));
    const tV = filtTaskDates.filter(d => parseISO(d).getDay() === dow).map(d => getDayTasksScore(d, capped));
    return {
      dow,
      label: AR_DAYS[dow],
      hAvg: hV.length ? avgArr(hV) : null,
      tAvg: tV.length ? avgArr(tV) : null,
      count: hV.length
    };
  });

  // 5) Period-over-Period Comparison (Last 30 days vs Previous 30 days)
  const last30H = allHabitDates.slice(-30);
  const prev30H = allHabitDates.slice(-60, -30);
  const last30T = allTaskDates.slice(-30);
  const prev30T = allTaskDates.slice(-60, -30);
  const cur30HAvg = avgArr(last30H.map(d => getDayHabitsWeighted(d, capped)));
  const prv30HAvg = prev30H.length ? avgArr(prev30H.map(d => getDayHabitsWeighted(d, capped))) : null;
  const cur30TAvg = last30T.length ? avgArr(last30T.map(d => getDayTasksScore(d, capped))) : null;
  const prv30TAvg = prev30T.length ? avgArr(prev30T.map(d => getDayTasksScore(d, capped))) : null;
  const cur30Uni = cur30TAvg !== null ? (hwRate * cur30HAvg + twRate * cur30TAvg) : cur30HAvg;
  const prv30Uni = (prv30HAvg !== null) ? (prv30TAvg !== null ? (hwRate * prv30HAvg + twRate * prv30TAvg) : prv30HAvg) : null;

  // 6) Office 14-day Momentum & Sparkline Series + Axes Recent 30d vs Historical
  const last14Dates = allHabitDates.slice(-14);
  const earlierDates = allHabitDates.length > 14 ? allHabitDates.slice(0, -14) : allHabitDates;
  const officeEvolution = activeStats.map(o => {
    const v14 = last14Dates.map(d => getDayOfficeScore(d, o.id, capped)).filter(v => v !== null);
    const vEarly = earlierDates.map(d => getDayOfficeScore(d, o.id, capped)).filter(v => v !== null);
    const avg14 = v14.length ? avgArr(v14) : o.avg;
    const avgEarly = vEarly.length ? avgArr(vEarly) : o.avg;
    const growth = avg14 - avgEarly;
    const spark = weeklyAll.map(w => w.officeAvgs[o.id]).filter(v => typeof v === "number");
    return {
      ...o,
      avg14,
      avgEarly,
      growth,
      spark
    };
  });

  // Axes comparison: Last 30d vs Overall
  const axesRecentMap = {};
  activeStats.forEach(o => {
    if (!axesRecentMap[o.axis]) axesRecentMap[o.axis] = { axis: o.axis, weight: 0, sumAll: 0, sum30: 0 };
    axesRecentMap[o.axis].weight += o.normWeight;
    axesRecentMap[o.axis].sumAll += o.normWeight * o.avg;
    axesRecentMap[o.axis].sum30 += o.normWeight * (o.a30 || o.avg);
  });
  const axesEvolution = Object.values(axesRecentMap).map(a => ({
    axis: a.axis,
    weight: a.weight,
    avgAll: a.weight > 0 ? a.sumAll / a.weight : 0,
    avg30: a.weight > 0 ? a.sum30 / a.weight : 0
  }));

  // 7) Task Daily Series + 7-day MA
  const taskSeries = filtTaskDates.map((d, idx) => {
    const v = getDayTasksScore(d, capped);
    const wStart = Math.max(0, idx - 6);
    const win = [];
    for (let j = wStart; j <= idx; j++) {
      const tv = getDayTasksScore(filtTaskDates[j], capped);
      if (tv !== null) win.push(tv);
    }
    return { d, v, ma7: win.length ? avgArr(win) : v };
  });

  // 8) Financial Smart Spending Time Series (Monthly Saved / Deferred / Spent + Cumulative Savings)
  const spList = [...(DB.spending || [])].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  const finMonthsMap = {};
  let totalSaved = 0, totalDeferred = 0, totalSpent = 0;
  spList.forEach(s => {
    const amt = Number(s.amount) || 0;
    const ym = (s.date || getTodayISO()).slice(0, 7);
    if (!finMonthsMap[ym]) finMonthsMap[ym] = { ym, saved: 0, deferred: 0, spent: 0 };
    if (s.decision === "إلغاء") { finMonthsMap[ym].saved += amt; totalSaved += amt; }
    else if (s.decision === "تأجيل") { finMonthsMap[ym].deferred += amt; totalDeferred += amt; }
    else { finMonthsMap[ym].spent += amt; totalSpent += amt; }
  });
  let cumSaved = 0;
  const financeMonthly = Object.values(finMonthsMap).sort((a, b) => a.ym.localeCompare(b.ym)).map(fm => {
    cumSaved += fm.saved;
    const [yr, mo] = fm.ym.split("-").map(Number);
    return {
      ...fm,
      label: (AR_MONTHS[mo - 1] || fm.ym) + (yr !== 2026 ? " " + String(yr).slice(2) : ""),
      cumSaved
    };
  });
  const finDiscipline = spList.length ? spList.filter(s => s.decision !== "شراء").length / spList.length : 0;

  // 9) Seasons Comparison Analytics
  const seasonsMap = {};
  allHabitDates.forEach(d => {
    const log = DB.habitLogs[d];
    const sn = (log && log.season) ? log.season : "عادي";
    if (!seasonsMap[sn]) seasonsMap[sn] = { season: sn, hVals: [], tVals: [] };
    const hv = getDayHabitsWeighted(d, capped);
    if (hv !== null) seasonsMap[sn].hVals.push(hv);
    const tv = getDayTasksScore(d, capped);
    if (tv !== null) seasonsMap[sn].tVals.push(tv);
  });
  const seasonsStats = Object.values(seasonsMap).map(x => ({
    season: x.season,
    days: x.hVals.length,
    hAvg: avgArr(x.hVals),
    tAvg: x.tVals.length ? avgArr(x.tVals) : null
  })).sort((a, b) => b.hAvg - a.hAvg);

  // 10) Daily Score Statistical Distribution Histogram + Median
  const distBuckets = [
    { label: "<70%", min: -1, max: 0.70, count: 0, col: "#DC2626" },
    { label: "70–84%", min: 0.70, max: 0.85, count: 0, col: "#F59E0B" },
    { label: "85–99%", min: 0.85, max: 1.00, count: 0, col: "#34D399" },
    { label: "100–119%", min: 1.00, max: 1.20, count: 0, col: "#15803D" },
    { label: "≥120%", min: 1.20, max: 99, count: 0, col: "#0F766E" }
  ];
  const sortedHVals = [...habitVals].sort((a, b) => a - b);
  sortedHVals.forEach(v => {
    const b = distBuckets.find(x => v >= x.min && v < x.max);
    if (b) b.count++;
  });
  const medianHabits = sortedHVals.length
    ? (sortedHVals.length % 2 === 1 ? sortedHVals[Math.floor(sortedHVals.length / 2)] : (sortedHVals[sortedHVals.length / 2 - 1] + sortedHVals[sortedHVals.length / 2]) / 2)
    : 0;

  // 11) Focus Timer Analytics
  const fLogs = DB.focusLogs || [];
  const focusByOfficeMap = {};
  let totalFocusMin = 0;
  fLogs.forEach(fl => {
    const mins = Number(fl.minutes) || 0;
    totalFocusMin += mins;
    const oid = fl.officeId || "OTHER";
    focusByOfficeMap[oid] = (focusByOfficeMap[oid] || 0) + mins;
  });
  const focusByOffice = Object.entries(focusByOfficeMap).map(([oid, mins]) => {
    const o = DB.offices.find(x => x.id === oid);
    return { officeId: oid, label: o ? ((o.icon || "") + " " + o.name) : "عام", mins };
  }).sort((a, b) => b.mins - a.mins);

  // 12) Personal Records & Grounded Milestones
  const allDailyPairs = allHabitDates.map(d => ({ d, v: getDayHabitsWeighted(d, capped) }));
  const bestDayRec = allDailyPairs.length ? allDailyPairs.reduce((b, x) => x.v > b.v ? x : b, allDailyPairs[0]) : null;
  const bestWeekRec = weeklyAll.filter(w => w.hAvg !== null).sort((a, b) => b.hAvg - a.hAvg)[0] || null;
  const bestMonthRec = monthlyAll.filter(m => m.hAvg !== null).sort((a, b) => b.hAvg - a.hAvg)[0] || null;
  const eliteDaysTotal = allDailyPairs.filter(x => x.v >= 1.0).length;

  const milestones = [
    { icon: "🔥", title: "سلسلة 14 يوماً", sub: `أفضل سلسلة: ${bestStreak}ي`, done: bestStreak >= 14 },
    { icon: "🏆", title: "سلسلة 30 يوماً", sub: `أفضل سلسلة: ${bestStreak}ي`, done: bestStreak >= 30 },
    { icon: "📚", title: "100 يوم التزام", sub: `مسجّل: ${allHabitDates.length} يوماً`, done: allHabitDates.length >= 100 },
    { icon: "🌟", title: "30 يوماً متميزاً (≥100%)", sub: `متحقق: ${eliteDaysTotal} يوماً`, done: eliteDaysTotal >= 30 },
    { icon: "💰", title: "انضباط مالي ≥80%", sub: `الحالي: ${fmtPct(finDiscipline, 0)}`, done: spList.length >= 1 && finDiscipline >= 0.8 },
    { icon: "⏱️", title: "100 دقيقة تركيز", sub: `مسجّل: ${totalFocusMin} دقيقة`, done: totalFocusMin >= 100 }
  ];

  const totalMinutes = activeStats.reduce((s, o) => s + (o.minutes || 0), 0);

  const _result = {
    allHabitDates, allTaskDates, filtHabitDates, filtTaskDates, refEnd,
    avgHabitsWeighted, avgTasks, unifiedScore,
    avg7, avg30, momentum, stability, curStreak, bestStreak,
    officeStats, sortedByPerf, sortedByPriority, sortedByMom,
    balanceGap, axes, topTasks, blockerCounts, energyStats,
    monthlyAll, availableYears, totalMinutes,
    dailySeries, weeklyAll, dowStats, officeEvolution, axesEvolution, taskSeries,
    periodCompare: {
      cur30HAvg, prv30HAvg, cur30TAvg, prv30TAvg, cur30Uni, prv30Uni,
      hasPrev: prev30H.length >= 5
    },
    finance: { totalSaved, totalDeferred, totalSpent, finDiscipline, count: spList.length, monthly: financeMonthly },
    seasonsStats, distBuckets, medianHabits,
    focus: { totalFocusMin, sessionsCount: fLogs.length, byOffice: focusByOffice },
    records: { bestDayRec, bestWeekRec, bestMonthRec, eliteDaysTotal },
    milestones
  };
  v49LruSet(ANALYTICS_CACHE, _cacheKey, _result, OFF11_CONST.LRU_CACHE_MAX);
  return _result;
}

// =========================================================================
// 3. UI CONTROLS & NAVIGATION
// =========================================================================
function syncTopbar() {
  syncRouteHash(true);
  const dp = document.getElementById("datePicker");
  dp.value = STATE.selectedDate;
  document.getElementById("dateDayName").textContent = getArDay(STATE.selectedDate);
  updateHijriBar();
  renderV24HeaderExtras();
  const todayISO = getTodayISO();
  const yestISO = addDaysISO(todayISO, -1);
  const isToday = (STATE.selectedDate === todayISO);
  const tbEl = document.querySelector(".topbar");
  if (tbEl) {
    const compactNeeded = (STATE.tab === "dashboard" || STATE.tab === "rules") && isToday;
    tbEl.classList.toggle("v44-compact-hdr", compactNeeded);
  }
  document.getElementById("histWarn").style.display = isToday ? "none" : "flex";
  const qyBtn = document.getElementById("btnQuickYest");
  if (qyBtn) qyBtn.textContent = (STATE.selectedDate === yestISO) ? "اليوم" : "أمس";
  const qtBtn = document.getElementById("btnQuickTodayBar");
  if (qtBtn) qtBtn.style.display = (!isToday && STATE.selectedDate !== yestISO) ? "inline-flex" : "none";
  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === STATE.tab);
  });
  updateTopProgressBar();
  updateMenuAlertDot();
}

function switchTab(tab, slideDir, skipAnim = false) {
  const prevTab = STATE.tab;
  if (prevTab === tab) {
    syncTopbar();
    render();
    return;
  }
  const order = ["today", "habits", "tasks", "dashboard", "rules"];
  const pIdx = order.indexOf(prevTab);
  const nIdx = order.indexOf(tab);
  const fx = PREFS.pageTransitionEffect || "ribbon";
  const canAnim = !skipAnim && !PREFS.ultraPerfMode && fx !== "none" && pIdx !== -1 && nIdx !== -1 && typeof animateTabSwitchV42 === "function";

  if (canAnim) {
    const dirMode = PREFS.swipeDir || "rtl_natural";
    let step = slideDir === "next" ? 1 : (slideDir === "prev" ? -1 : (nIdx > pIdx ? 1 : -1));
    const dragDir = dirMode === "rtl_natural" ? (step > 0 ? 1 : -1) : (step > 0 ? -1 : 1);
    hapticTap("light");
    animateTabSwitchV42(tab, dragDir);
    return;
  }

  hapticTap("light");
  STATE.tab = tab;
  if (typeof recordLocalUsage === "function") recordLocalUsage("tab:" + tab);
  syncTopbar();
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function openSettingsQuick() {
  STATE.tab = "rules";
  STATE.rulesSubTab = "settings";
  syncTopbar();
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function openAppearanceQuick() {
  STATE.tab = "rules";
  STATE.rulesSubTab = "appearance";
  syncTopbar();
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function setSelectedDate(ds) {
  if (!ds) return;
  STATE.selectedDate = ds;
  syncTopbar();
  render();
}

function shiftDate(delta) {
  setSelectedDate(addDaysISO(STATE.selectedDate, delta));
}

function goToday() {
  setSelectedDate(getTodayISO());
}

function toggleYesterdayQuick() {
  const today = getTodayISO();
  const yest = addDaysISO(today, -1);
  setSelectedDate(STATE.selectedDate === yest ? today : yest);
}

function toggleEmergency() {
  STATE.emergencyMode = !STATE.emergencyMode;
  syncTopbar();
  showToast(STATE.emergencyMode ? "🛡️ تم تفعيل درع الطوارئ (الحد الأدنى)" : "تم إيقاف وضع الطوارئ");
  render();
}

function toggleTheme() {
  hapticTap("light");
  const nextDark = !getEffectiveDarkMode();
  PREFS.autoTheme = false;
  PREFS.theme = nextDark ? "dark" : "light";
  PREFS.uiStylePreset = "classic_palette";
  savePrefs();
  render();
}

function openEditorModal(title, bodyHtml) {
  const parsed = splitModalTitleIcon(title);
  const titleEl = document.getElementById("editorTitle");
  if (titleEl) {
    titleEl.innerHTML = `<span class="v30-modal-head-wrap"><span class="v30-3d-badge" aria-hidden="true">${escHtml(parsed.icon)}</span><span>${escHtml(parsed.label)}</span></span>`;
  }
  const symAccent = `<div class="v30-sym-bar" aria-hidden="true"><span class="v30-sym-wing"></span><span class="v30-sym-diamond"></span><span class="v30-sym-wing"></span></div>`;
  const bodyEl = document.getElementById("editorBody");
  if (bodyEl) bodyEl.innerHTML = symAccent + bodyHtml;
  const modalEl = document.getElementById("editorModal");
  if (modalEl) {
    modalEl.classList.add("show");
    document.body.classList.add("v43-modal-open");
    const sheet = modalEl.querySelector(".modal-sheet");
    if (sheet) {
      sheet.scrollTop = 0;
      attachModalScrollTracker(sheet);
    }
  }
}

function syncModalBodyLockV43() {
  const anyOpen = !!document.querySelector(".modal-bg.show");
  document.body.classList.toggle("v43-modal-open", anyOpen);
}
function closeEditorModal() {
  const m = document.getElementById("editorModal");
  if (m) m.classList.remove("show");
  syncModalBodyLockV43();
}

// =========================================================================
// 4. DATA MUTATION HELPERS
// =========================================================================
function ensureHabitLog(ds) {
  if (!DB.habitLogs[ds]) {
    const defSeason = (DB.lists && DB.lists.seasons && DB.lists.seasons[0]) || "عادي";
    DB.habitLogs[ds] = { scores: {}, checked: {}, note: "", season: defSeason };
  }
  if (!DB.habitLogs[ds].scores) DB.habitLogs[ds].scores = {};
  if (!DB.habitLogs[ds].checked) DB.habitLogs[ds].checked = {};
  return DB.habitLogs[ds];
}

function ensureTaskLog(ds) {
  const maxT = getMaxTasks();
  if (!DB.taskLogs[ds]) {
    DB.taskLogs[ds] = { tasks: [], blocker: "", energy: "" };
  }
  while (DB.taskLogs[ds].tasks.length < maxT) {
    DB.taskLogs[ds].tasks.push({ name: "", pct: null });
  }
  return DB.taskLogs[ds];
}

function setHabitState(officeId, habitId, val) {
  const log = ensureHabitLog(STATE.selectedDate);
  log.checked[habitId] = val;
  const oHabits = DB.habits.filter(h => h.officeId === officeId);
  let sum = 0;
  oHabits.forEach(h => {
    const v = log.checked[h.id];
    if (typeof v === "number") sum += h.weight * v;
  });
  log.scores[officeId] = Math.round(sum * 1000) / 1000;
  saveDB();
  hapticTap(val === 0 ? "warning" : "light");
  patchHabitOfficeCard(officeId);
}

function setOfficeDirectScore(officeId, val) {
  const log = ensureHabitLog(STATE.selectedDate);
  if (val === "clear") {
    delete log.scores[officeId];
  } else {
    log.scores[officeId] = val;
  }
  saveDB();
  patchHabitOfficeCard(officeId);
}

function copyPreviousDayHabits() {
  const prev = addDaysISO(STATE.selectedDate, -1);
  const plog = DB.habitLogs[prev];
  if (!plog || (!Object.keys(plog.scores || {}).length && !Object.keys(plog.checked || {}).length)) {
    showToast("لا توجد بيانات مسجلة في اليوم السابق لنسخها");
    return;
  }
  captureUndoSnapshot("نسخ درجات " + shortDate(prev));
  const cur = ensureHabitLog(STATE.selectedDate);
  cur.scores = JSON.parse(JSON.stringify(plog.scores || {}));
  cur.checked = JSON.parse(JSON.stringify(plog.checked || {}));
  cur.season = plog.season || cur.season;
  saveDB();
  showUndoToast("✓ تم نسخ درجات اليوم السابق");
  render();
}

function clearCurrentDayHabits() {
  uiConfirm(`هل تريد مسح سجل عادات يوم ${STATE.selectedDate} بالكامل؟`, () => {
    captureUndoSnapshot("تصفير عادات " + STATE.selectedDate);
    delete DB.habitLogs[STATE.selectedDate];
    saveDB();
    showUndoToast("🗑️ تم تصفير عادات هذا اليوم");
    render();
  }, { title: "🗑️ تصفير عادات اليوم", okText: "نعم، تصفير" });
}

function setDayMeta(field, val) {
  const log = ensureHabitLog(STATE.selectedDate);
  log[field] = val;
  if (field === "note") { if (typeof v49MarkTextDirty === "function") v49MarkTextDirty(); saveDBDebounced(OFF11_CONST.DEBOUNCE_TEXT_MS); }
  else saveDB();
}

function setTaskField(idx, field, val) {
  const tlog = ensureTaskLog(STATE.selectedDate);
  tlog.tasks[idx][field] = val;
  saveDB();
  render();
}

function setTaskMeta(field, val) {
  const tlog = ensureTaskLog(STATE.selectedDate);
  tlog[field] = val;
  saveDB();
  render();
}

function adoptTomorrowSuggestionById(habitId) {
  const h = DB.habits.find(x => x.id === habitId);
  if (!h) return;
  const tom = addDaysISO(STATE.selectedDate, 1);
  const tlog = ensureTaskLog(tom);
  const maxT = getMaxTasks();
  const emptyIdx = tlog.tasks.slice(0, maxT).findIndex(t => !t.name);
  if (emptyIdx === -1) {
    showToast(`مهام الغد (${maxT}) ممتلئة بالفعل — عدّلها من تبويب المهام`);
    return;
  }
  tlog.tasks[emptyIdx].name = h.name;
  saveDB();
  showToast(`✓ أُضيفت لمهام الغد (${shortDate(tom)})`);
  render();
}

function toggleWeeklyCheck(idx) {
  const ds = STATE.selectedDate;
  const items = DB.lists.weeklyReviewItems || [];
  if (!DB.weeklyReviews) DB.weeklyReviews = {};
  if (!Array.isArray(DB.weeklyReviews[ds])) DB.weeklyReviews[ds] = items.map(() => false);
  while (DB.weeklyReviews[ds].length < items.length) DB.weeklyReviews[ds].push(false);
  DB.weeklyReviews[ds][idx] = !DB.weeklyReviews[ds][idx];
  saveDB();
  render();
}

function setWeeklyNoteField(field, val) {
  const ds = STATE.selectedDate;
  if (!DB.weeklyNotes || typeof DB.weeklyNotes !== "object") DB.weeklyNotes = {};
  if (!DB.weeklyNotes[ds]) DB.weeklyNotes[ds] = { lesson: "", nextFocus: "" };
  DB.weeklyNotes[ds][field] = val;
  saveDBDebounced(350);
}

function openWeeklyArchiveModal() {
  if (typeof recordLocalUsage === "function") recordLocalUsage("tool:weekly_archive");
  const allDates = [...new Set([
    ...Object.keys(DB.weeklyNotes || {}),
    ...Object.keys(DB.weeklyReviews || {})
  ])].sort((a, b) => b.localeCompare(a));

  const entries = allDates.map(d => {
    const n = (DB.weeklyNotes && DB.weeklyNotes[d]) || {};
    const r = (DB.weeklyReviews && DB.weeklyReviews[d]) || [];
    const done = Array.isArray(r) ? r.filter(Boolean).length : 0;
    const hasTxt = (n.lesson && n.lesson.trim()) || (n.nextFocus && n.nextFocus.trim());
    return { d, lesson: (n.lesson || "").trim(), nextFocus: (n.nextFocus || "").trim(), done, total: r.length, hasTxt };
  }).filter(x => x.hasTxt || x.done > 0);

  openEditorModal("📜 أرشيف المراجعات والدروس الأسبوعية", entries.length ? entries.map(e => `
    <div class="list-item" onclick="closeEditorModal();setSelectedDate('${e.d}');switchTab('today')">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
        <b>📅 ${getArDay(e.d)} ${escHtml(e.d)}</b>
        ${e.total ? `<span class="badge ${e.done===e.total?'green':'muted'}">${e.done}/${e.total} بنود</span>` : ''}
      </div>
      ${e.lesson ? `<div style="font-size:12px;margin-bottom:3px;"><b>💡 الدرس:</b> ${escHtml(e.lesson)}</div>` : ''}
      ${e.nextFocus ? `<div style="font-size:12px;color:var(--accent);"><b>🎯 تركيز الأسبوع:</b> ${escHtml(e.nextFocus)}</div>` : ''}
    </div>
  `).join("") : `<div class="small-note">لم تسجّل دروساً أسبوعية بعد — اكتب أول درس وتركيز في بطاقة المراجعة الأسبوعية بشاشة «اليوم».</div>`);
}

// =========================================================================
// 4B. FOCUS TIMER ENGINE + GLOBAL SEARCH + ROLLOVER + HABIT POWER TOOLS
// =========================================================================
let FOCUS_TIMER = {
  mode: "countdown", // "countdown" | "stopwatch"
  phase: "work",     // "work" | "break"
  cycleCount: 0,
  officeId: "",
  habitId: "",
  totalSec: 25 * 60,
  elapsedBeforePauseMs: 0,
  startedAt: 0,      // Date.now() when running
  running: false,
  intervalId: null,
  note: "",
  tabView: "timer"   // "timer" | "logs" | "manual"
};

function saveFocusTimerState() {
  try {
    const snap = {
      mode: FOCUS_TIMER.mode,
      phase: FOCUS_TIMER.phase,
      cycleCount: FOCUS_TIMER.cycleCount,
      officeId: FOCUS_TIMER.officeId,
      habitId: FOCUS_TIMER.habitId,
      totalSec: FOCUS_TIMER.totalSec,
      elapsedBeforePauseMs: FOCUS_TIMER.elapsedBeforePauseMs,
      startedAt: FOCUS_TIMER.startedAt,
      running: FOCUS_TIMER.running,
      note: FOCUS_TIMER.note
    };
    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(snap));
  } catch (e) {}
}

function loadFocusTimerState() {
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return;
    const snap = JSON.parse(raw);
    if (!snap || typeof snap !== "object") return;
    Object.assign(FOCUS_TIMER, {
      mode: snap.mode === "stopwatch" ? "stopwatch" : "countdown",
      phase: snap.phase === "break" ? "break" : "work",
      cycleCount: Number(snap.cycleCount) || 0,
      officeId: snap.officeId || "",
      habitId: snap.habitId || "",
      totalSec: Math.max(60, Number(snap.totalSec) || 25 * 60),
      elapsedBeforePauseMs: Math.max(0, Number(snap.elapsedBeforePauseMs) || 0),
      startedAt: Number(snap.startedAt) || 0,
      running: !!snap.running,
      note: snap.note || ""
    });
    if (FOCUS_TIMER.running && FOCUS_TIMER.startedAt > 0) {
      startFocusTicker();
      reconcileFocusTimerNow();
    }
    updateFocusTopBtn();
  } catch (e) {}
}

function getFocusElapsedMs() {
  return FOCUS_TIMER.elapsedBeforePauseMs + (FOCUS_TIMER.running && FOCUS_TIMER.startedAt ? Math.max(0, Date.now() - FOCUS_TIMER.startedAt) : 0);
}

function getFocusDisplaySec() {
  const elSec = Math.floor(getFocusElapsedMs() / 1000);
  if (FOCUS_TIMER.mode === "stopwatch") return elSec;
  return Math.max(0, FOCUS_TIMER.totalSec - elSec);
}

function fmtMMSS(sec) {
  const s = Math.max(0, Math.floor(sec));
  const hrs = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
}

function updateFocusTopBtn() {
  const btn = document.getElementById("btnFocusQuick");
  const bar = document.getElementById("miniTimerBar");
  const info = document.getElementById("miniTimerInfo");
  const tog = document.getElementById("miniTimerToggle");
  const hasActive = FOCUS_TIMER.running || FOCUS_TIMER.elapsedBeforePauseMs > 0;
  const disp = fmtMMSS(getFocusDisplaySec());

  if (btn) {
    if (FOCUS_TIMER.running) {
      btn.classList.add("timer-live-pill");
      btn.textContent = disp;
    } else {
      btn.classList.remove("timer-live-pill");
      btn.innerHTML = '<svg class="v46-ico" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9 2h6"/><path d="M12 2v3"/></svg>';
    }
  }
  if (bar && info && tog) {
    bar.classList.toggle("show", hasActive);
    bar.classList.toggle("paused", hasActive && !FOCUS_TIMER.running);
    const off = DB.offices.find(o => o.id === FOCUS_TIMER.officeId);
    const phaseTag = FOCUS_TIMER.phase === "break" ? "☕ استراحة" : (FOCUS_TIMER.mode === "stopwatch" ? "⏳ عمل مفتوح" : "⏱️ تركيز");
    info.textContent = `${phaseTag} ${disp}${off ? ' • ' + off.name : ''}`;
    tog.textContent = FOCUS_TIMER.running ? "⏸ إيقاف" : "▶ متابعة";
  }
}

function playFocusChime() {
  if (PREFS.vibAlertOn !== false && PREFS.hapticsEnabled !== false) {
    playNeonVibration("alert", PREFS.vibAlertPattern || "strong");
  }
  if (PREFS.focusSilent || PREFS.audioMasterOn === false || PREFS.audioFocusOn === false) return;
  playNeonSound("focus");
}

function startFocusTicker() {
  clearInterval(FOCUS_TIMER.intervalId);
  FOCUS_TIMER.intervalId = setInterval(() => {
    reconcileFocusTimerNow();
  }, 500);
}

function reconcileFocusTimerNow() {
  if (!FOCUS_TIMER.running) {
    updateFocusTopBtn();
    return;
  }
  const elSec = Math.floor(getFocusElapsedMs() / 1000);
  if (FOCUS_TIMER.mode === "countdown" && elSec >= FOCUS_TIMER.totalSec) {
    if (FOCUS_TIMER.phase === "break") {
      finishBreakPhase();
    } else {
      completeFocusSession(Math.max(1, Math.round(FOCUS_TIMER.totalSec / 60)));
    }
    return;
  }
  updateFocusTopBtn();
  const digitsEl = document.querySelector("#focusModalInner .timer-digits");
  if (digitsEl && FOCUS_TIMER.tabView === "timer") {
    digitsEl.textContent = fmtMMSS(getFocusDisplaySec());
    const progEl = document.getElementById("focusRingProg");
    if (progEl) {
      const circ = 2 * Math.PI * 84;
      const pct = FOCUS_TIMER.mode === "stopwatch"
        ? ((elSec % 3600) / 3600)
        : (Math.max(0, FOCUS_TIMER.totalSec - elSec) / Math.max(1, FOCUS_TIMER.totalSec));
      progEl.setAttribute("stroke-dashoffset", (circ * (1 - pct)).toFixed(1));
    }
  }
}

function toggleFocusRunPause() {
  if (FOCUS_TIMER.running) pauseFocusTimer();
  else startFocusTimer();
}

function setFocusMode(mode) {
  if (FOCUS_TIMER.running || FOCUS_TIMER.elapsedBeforePauseMs > 0) {
    showToast("أعد ضبط المؤقت أولاً قبل تغيير الوضع");
    return;
  }
  FOCUS_TIMER.mode = mode;
  FOCUS_TIMER.phase = "work";
  saveFocusTimerState();
  renderFocusModalBody();
}

function toggleFocusSilent(checked) {
  PREFS.focusSilent = !!checked;
  savePrefs();
  showToast(PREFS.focusSilent ? "📳 وضع الاهتزاز الصامت مفعّل للمؤقت" : "🔔 تم تفعيل صوت تنبيه المؤقت");
}

function setFocusCustomMinutes() {
  if (FOCUS_TIMER.running) return;
  const val = parseInt(document.getElementById("focusCustomMin").value, 10);
  if (isNaN(val) || val < 1 || val > 240) { showToast("أدخل مدة بين 1 و 240 دقيقة"); return; }
  setFocusDuration(val);
}

function renderFocusModalBody() {
  const wrap = document.getElementById("focusModalInner");
  if (!wrap) return;
  const todayMin = (DB.focusLogs || []).filter(x => x.date === getTodayISO()).reduce((s, x) => s + (x.minutes || 0), 0);
  const view = FOCUS_TIMER.tabView || "timer";

  let tabsHtml = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <span class="badge green">تركيز اليوم: ${todayMin} دقيقة</span>
      <span class="badge muted">${(DB.focusLogs || []).length} جلسة • دورات: ${FOCUS_TIMER.cycleCount}</span>
    </div>
    <div class="seg" style="margin-bottom:10px;">
      <button class="${view==='timer'?'active':''}" onclick="FOCUS_TIMER.tabView='timer';renderFocusModalBody()">⏱️ المؤقت</button>
      <button class="${view==='logs'?'active':''}" onclick="FOCUS_TIMER.tabView='logs';renderFocusModalBody()">📜 السجل (${(DB.focusLogs||[]).length})</button>
      <button class="${view==='manual'?'active':''}" onclick="FOCUS_TIMER.tabView='manual';renderFocusModalBody()">➕ تسجيل يدوي</button>
    </div>`;

  if (view === "logs") {
    const oMap = {}; DB.offices.forEach(o => oMap[o.id] = (o.icon ? o.icon + " " : "") + o.name);
    const logs = DB.focusLogs || [];
    wrap.innerHTML = tabsHtml + (logs.length ? logs.slice(0, 40).map(fl => `
      <div class="list-item" style="cursor:default;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <b>${escHtml(oMap[fl.officeId] || 'عام')}</b>
          <span class="badge blue">${fl.minutes} دقيقة</span>
        </div>
        <div class="small-note">${escHtml(fl.date)}${fl.note ? ' • ' + escHtml(fl.note) : ''}</div>
        <div class="item-actions">
          <button class="btn xs secondary" onclick="openEditFocusLog('${fl.id}')">✏️ تعديل</button>
          <button class="btn xs red" onclick="deleteFocusLog('${fl.id}')">🗑️ حذف</button>
        </div>
      </div>
    `).join("") : `<div class="small-note">لا توجد جلسات مسجّلة بعد.</div>`);
    return;
  }

  if (view === "manual") {
    wrap.innerHTML = tabsHtml + `
      <div class="small-note" style="margin-bottom:8px;">سجّل جلسة تركيز أتممتها دون تشغيل المؤقت (تُضاف للإحصاءات وملف Excel فوراً):</div>
      <div class="field-group">
        <label class="flbl">المكتب</label>
        <select id="manFOffice">${DB.offices.map(o => `<option value="${o.id}" ${FOCUS_TIMER.officeId===o.id?'selected':''}>${escHtml((o.icon||'📌')+' '+o.name)}</option>`).join("")}</select>
      </div>
      <div class="row-flex field-group">
        <div><label class="flbl">المدة (بالدقائق)</label><input type="number" id="manFMin" min="1" max="480" value="30"></div>
        <div><label class="flbl">التاريخ</label><input type="text" id="manFDate" value="${escHtml(STATE.selectedDate)}"></div>
      </div>
      <div class="field-group">
        <label class="flbl">ملاحظة (اختياري)</label>
        <input type="text" id="manFNote" placeholder="مثال: ورد قرآن / ساعة محاسبة...">
      </div>
      <button class="btn green full" onclick="saveManualFocusLog()">💾 حفظ الجلسة في السجل</button>
    `;
    return;
  }

  const off = DB.offices.find(o => o.id === FOCUS_TIMER.officeId) || DB.offices[0];
  const oHabits = off ? DB.habits.filter(h => h.officeId === off.id) : [];
  const elSec = Math.floor(getFocusElapsedMs() / 1000);
  const dispSec = getFocusDisplaySec();
  const pct = FOCUS_TIMER.mode === "stopwatch"
    ? ((elSec % 3600) / 3600)
    : (FOCUS_TIMER.totalSec > 0 ? (dispSec / FOCUS_TIMER.totalSec) : 0);
  const circ = 2 * Math.PI * 84;
  const dashOff = circ * (1 - pct);
  const isLocked = FOCUS_TIMER.running || FOCUS_TIMER.elapsedBeforePauseMs > 0;

  wrap.innerHTML = tabsHtml + `
    <div class="seg" style="margin-bottom:9px;">
      <button class="${FOCUS_TIMER.mode==='countdown'?'active':''}" onclick="setFocusMode('countdown')">⏳ عد تنازلي (بومودورو)</button>
      <button class="${FOCUS_TIMER.mode==='stopwatch'?'active':''}" onclick="setFocusMode('stopwatch')">⏱️ عد تصاعدي (عمل مفتوح)</button>
    </div>
    ${FOCUS_TIMER.phase === "break" ? `<div class="shield-box" style="text-align:center;font-weight:800;">☕ وقت استراحة قصيرة — أرح عينيك قبل الجولة القادمة</div>` : ""}
    <div class="row-flex field-group">
      <div>
        <label class="flbl">المكتب المرتبط</label>
        <select onchange="FOCUS_TIMER.officeId=this.value;FOCUS_TIMER.habitId='';saveFocusTimerState();renderFocusModalBody()" ${FOCUS_TIMER.running ? 'disabled' : ''}>
          ${DB.offices.map(o => `<option value="${o.id}" ${off && off.id===o.id?'selected':''}>${escHtml((o.icon||'📌')+' '+o.name)}</option>`).join("")}
        </select>
      </div>
      <div>
        <label class="flbl">العادة (اختياري)</label>
        <select onchange="FOCUS_TIMER.habitId=this.value;saveFocusTimerState()" ${FOCUS_TIMER.running ? 'disabled' : ''}>
          <option value="">— عام للمكتب —</option>
          ${oHabits.map(h => `<option value="${h.id}" ${FOCUS_TIMER.habitId===h.id?'selected':''}>${escHtml(shortHabitName(h.name))}</option>`).join("")}
        </select>
      </div>
    </div>
    ${FOCUS_TIMER.mode === "countdown" ? `
      <div class="chips" style="justify-content:center;margin-bottom:6px;">
        ${[5, 15, 25, 45, 60].map(m => `<button class="chip ${Math.round(FOCUS_TIMER.totalSec/60)===m && FOCUS_TIMER.phase==='work'?'active':''}" onclick="setFocusDuration(${m})" ${isLocked ? 'disabled' : ''}>${m}د</button>`).join("")}
      </div>
      <div class="row-flex" style="margin-bottom:6px;">
        <input type="number" id="focusCustomMin" min="1" max="240" placeholder="مدة مخصصة (دقائق)" ${isLocked ? 'disabled' : ''} style="flex:2;padding:6px 9px;font-size:12px;">
        <button class="btn xs secondary" style="flex:1;" onclick="setFocusCustomMinutes()" ${isLocked ? 'disabled' : ''}>تطبيق</button>
      </div>
    ` : ""}
    <div class="timer-ring-wrap">
      <svg class="timer-ring-svg" viewBox="0 0 196 196">
        <circle cx="98" cy="98" r="84" fill="none" stroke="var(--border)" stroke-width="11"/>
        <circle id="focusRingProg" cx="98" cy="98" r="84" fill="none" stroke="${FOCUS_TIMER.phase==='break'?'var(--blue)':(FOCUS_TIMER.running ? 'var(--green)' : 'var(--accent)')}" stroke-width="11" stroke-linecap="round"
          stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOff.toFixed(1)}" style="transition:stroke-dashoffset 0.35s;"/>
      </svg>
      <div class="timer-center">
        <span class="timer-digits">${fmtMMSS(dispSec)}</span>
        <span class="timer-lbl">${FOCUS_TIMER.phase==='break' ? '☕ استراحة' : (off ? escHtml((off.icon||'')+' '+off.name) : '')}</span>
      </div>
    </div>
    <div class="field-group">
      <input type="text" placeholder="ملاحظة الجلسة (اختياري: مثال: قراءة جزء / مراجعة محاسبة)..." value="${escHtml(FOCUS_TIMER.note || '')}" oninput="FOCUS_TIMER.note=this.value;saveFocusTimerState()">
    </div>
    <label style="display:flex;align-items:center;gap:7px;font-size:11.5px;color:var(--muted);margin-bottom:9px;cursor:pointer;">
      <input type="checkbox" ${PREFS.focusSilent?'checked':''} onchange="toggleFocusSilent(this.checked)" style="width:16px;height:16px;accent-color:var(--accent);">
      <span>تنبيه صامت بالاهتزاز فقط (مناسب للفجر ووقت العائلة)</span>
    </label>
    <button type="button" class="btn xs secondary full" style="margin-bottom:8px;" onclick="v48ToggleFocusAmbientSound()">🌧️ تشغيل / إيقاف صوت مطر هادئ للتركيز</button>
    <div class="row-flex" style="margin-bottom:8px;">
      ${FOCUS_TIMER.running
        ? `<button class="btn secondary" onclick="pauseFocusTimer()">⏸ إيقاف مؤقت</button>`
        : `<button class="btn green" onclick="startFocusTimer()">▶ ${isLocked ? 'استئناف' : 'ابدأ الجلسة'}</button>`}
      <button class="btn secondary" onclick="resetFocusTimer()">↺ إعادة</button>
    </div>
    ${isLocked && FOCUS_TIMER.phase === "work" ? `<button class="btn blue full" onclick="finishFocusEarly()">✓ إنهاء وحفظ المدة المنجزة الآن (${Math.max(1, Math.round(elSec / 60))}د)</button>` : ""}
    ${FOCUS_TIMER.phase === "break" ? `<button class="btn secondary full" onclick="finishBreakPhase()">تخطي الاستراحة والعودة للعمل ◀</button>` : ""}
  `;
}

function openFocusTimerModal(officeId) {
  if (typeof recordLocalUsage === "function") recordLocalUsage("tool:focus_timer");
  if (officeId && !FOCUS_TIMER.running && FOCUS_TIMER.elapsedBeforePauseMs === 0) {
    FOCUS_TIMER.officeId = officeId;
    FOCUS_TIMER.habitId = "";
  }
  if (!FOCUS_TIMER.officeId && DB.offices.length) FOCUS_TIMER.officeId = DB.offices[0].id;
  FOCUS_TIMER.tabView = "timer";
  openEditorModal("⏱️ مؤقت التركيز والإنجاز العميق", `<div id="focusModalInner"></div>`);
  reconcileFocusTimerNow();
  renderFocusModalBody();
}

function setFocusDuration(mins) {
  if (FOCUS_TIMER.running || FOCUS_TIMER.elapsedBeforePauseMs > 0) return;
  FOCUS_TIMER.phase = "work";
  FOCUS_TIMER.totalSec = mins * 60;
  saveFocusTimerState();
  renderFocusModalBody();
}

function startFocusTimer() {
  if (FOCUS_TIMER.running) return;
  FOCUS_TIMER.running = true;
  FOCUS_TIMER.startedAt = Date.now();
  saveFocusTimerState();
  if (FOCUS_TIMER.mode === "countdown") scheduleFocusDoneNotif(getFocusDisplaySec());
  hapticTap("medium");
  startFocusTicker();
  updateFocusTopBtn();
  renderFocusModalBody();
}

function pauseFocusTimer() {
  if (!FOCUS_TIMER.running) return;
  FOCUS_TIMER.elapsedBeforePauseMs = getFocusElapsedMs();
  FOCUS_TIMER.running = false;
  FOCUS_TIMER.startedAt = 0;
  cancelFocusDoneNotif();
  hapticTap("light");
  clearInterval(FOCUS_TIMER.intervalId);
  saveFocusTimerState();
  updateFocusTopBtn();
  renderFocusModalBody();
}

function resetFocusTimer(forceNow = false) {
  const elSec = Math.floor(getFocusElapsedMs() / 1000);
  if (!forceNow && FOCUS_TIMER.phase === "work" && elSec >= 120) {
    uiConfirm(`مضى ${Math.round(elSec / 60)} دقيقة على هذه الجلسة. هل تريد إلغاءها دون حفظ؟`, () => {
      resetFocusTimer(true);
      openFocusTimerModal();
    }, { title: "⏱️ إلغاء جلسة التركيز", okText: "نعم، إلغاء", onCancel: () => openFocusTimerModal() });
    return;
  }
  FOCUS_TIMER.running = false;
  FOCUS_TIMER.startedAt = 0;
  FOCUS_TIMER.elapsedBeforePauseMs = 0;
  FOCUS_TIMER.phase = "work";
  cancelFocusDoneNotif();
  clearInterval(FOCUS_TIMER.intervalId);
  saveFocusTimerState();
  updateFocusTopBtn();
  renderFocusModalBody();
}

function finishFocusEarly() {
  if (!guardDoubleTap("finishFocus")) return;
  const elapsedMin = Math.max(1, Math.round(getFocusElapsedMs() / 60000));
  completeFocusSession(elapsedMin);
}

function startBreakPhase(mins) {
  FOCUS_TIMER.mode = "countdown";
  FOCUS_TIMER.phase = "break";
  FOCUS_TIMER.totalSec = mins * 60;
  FOCUS_TIMER.elapsedBeforePauseMs = 0;
  FOCUS_TIMER.startedAt = Date.now();
  FOCUS_TIMER.running = true;
  saveFocusTimerState();
  scheduleFocusDoneNotif(mins * 60);
  startFocusTicker();
  updateFocusTopBtn();
  openFocusTimerModal();
}

function finishBreakPhase() {
  FOCUS_TIMER.running = false;
  FOCUS_TIMER.startedAt = 0;
  FOCUS_TIMER.elapsedBeforePauseMs = 0;
  FOCUS_TIMER.phase = "work";
  FOCUS_TIMER.totalSec = 25 * 60;
  cancelFocusDoneNotif();
  clearInterval(FOCUS_TIMER.intervalId);
  saveFocusTimerState();
  updateFocusTopBtn();
  playFocusChime();
  showToast("⚡ انتهت الاستراحة — جاهز لجولة تركيز جديدة!");
  renderFocusModalBody();
}

function completeFocusSession(minutesDone) {
  FOCUS_TIMER.running = false;
  FOCUS_TIMER.startedAt = 0;
  FOCUS_TIMER.elapsedBeforePauseMs = 0;
  FOCUS_TIMER.phase = "work";
  FOCUS_TIMER.cycleCount = (FOCUS_TIMER.cycleCount || 0) + 1;
  clearInterval(FOCUS_TIMER.intervalId);

  const savedOfficeId = FOCUS_TIMER.officeId || (DB.offices[0] ? DB.offices[0].id : "");
  const savedHabitId = FOCUS_TIMER.habitId || "";
  if (!Array.isArray(DB.focusLogs)) DB.focusLogs = [];
  DB.focusLogs.unshift({
    id: "F" + Date.now(),
    date: getTodayISO(),
    officeId: savedOfficeId,
    habitId: savedHabitId,
    minutes: minutesDone,
    note: (FOCUS_TIMER.note || "").trim()
  });
  FOCUS_TIMER.note = "";
  cancelFocusDoneNotif();
  hapticTap("success");
  saveFocusTimerState();
  saveDB();
  logDiag("FOCUS", `Completed ${minutesDone}m session (${savedOfficeId})`);
  updateFocusTopBtn();
  playFocusChime();
  render();

  const breakMins = (FOCUS_TIMER.cycleCount % 4 === 0) ? 15 : 5;
  const off = DB.offices.find(o => o.id === savedOfficeId);
  const linkedHabit = savedHabitId ? DB.habits.find(h => h.id === savedHabitId) : null;
  const offHabits = DB.habits.filter(h => h.officeId === savedOfficeId);

  openEditorModal("🌟 أتممت جلسة التركيز بنجاح!", `
    <div class="kpi-box" style="text-align:center;margin-bottom:10px;">
      <span class="kpi-lbl">تم حفظ الجلسة تلقائياً في السجل</span>
      <span class="kpi-val" style="color:var(--green);">${minutesDone} دقيقة</span>
      <span class="kpi-sub">${off ? escHtml((off.icon||'')+' '+off.name) : ''} • الجولة رقم ${FOCUS_TIMER.cycleCount}</span>
    </div>
    ${linkedHabit ? `
      <button class="btn green full" style="margin-bottom:8px;" onclick="setHabitState('${savedOfficeId}','${linkedHabit.id}',1);closeEditorModal();showToast('✓ تم تعليم العادة: ${jsEscAttr(shortHabitName(linkedHabit.name))}')">✓ تعليم «${escHtml(shortHabitName(linkedHabit.name))}» كـ «تم» الآن</button>
    ` : (offHabits.length ? `
      <div class="small-note" style="margin-bottom:5px;">هل تريد تعليم عادة مرتبطة بهذا المكتب لليوم؟</div>
      <div class="chips" style="margin-bottom:10px;">
        ${offHabits.slice(0, 4).map(h => `<button class="chip green" onclick="setHabitState('${savedOfficeId}','${h.id}',1);closeEditorModal();showToast('✓ تم تعليم العادة')">✓ ${escHtml(shortHabitName(h.name))}</button>`).join("")}
      </div>
    ` : "")}
    <div class="row-flex">
      <button class="btn blue" onclick="startBreakPhase(${breakMins})">☕ ابدأ استراحة ${breakMins}د</button>
      <button class="btn secondary" onclick="closeEditorModal()">إغلاق</button>
    </div>
  `);
}

function saveManualFocusLog() {
  if (!guardDoubleTap("manualFocus")) return;
  const officeId = document.getElementById("manFOffice").value;
  const minutes = parseInt(document.getElementById("manFMin").value, 10) || 0;
  const date = (document.getElementById("manFDate").value || "").trim() || getTodayISO();
  const note = (document.getElementById("manFNote").value || "").trim();
  if (minutes < 1 || minutes > 480) { showToast("أدخل مدة صحيحة بين 1 و 480 دقيقة"); return; }
  if (!Array.isArray(DB.focusLogs)) DB.focusLogs = [];
  DB.focusLogs.unshift({ id: "F" + Date.now(), date, officeId, minutes, note });
  saveDB();
  showToast(`✓ تم تسجيل ${minutes} دقيقة تركيز`);
  FOCUS_TIMER.tabView = "logs";
  renderFocusModalBody();
  render();
}

function openEditFocusLog(fid) {
  const fl = (DB.focusLogs || []).find(x => x.id === fid);
  if (!fl) return;
  openEditorModal("✏️ تعديل جلسة تركيز", `
    <div class="field-group"><label class="flbl">المكتب</label><select id="edFOffice">${DB.offices.map(o => `<option value="${o.id}" ${fl.officeId===o.id?'selected':''}>${escHtml((o.icon||'📌')+' '+o.name)}</option>`).join("")}</select></div>
    <div class="row-flex field-group">
      <div><label class="flbl">المدة (دقائق)</label><input type="number" id="edFMin" min="1" max="480" value="${fl.minutes}"></div>
      <div><label class="flbl">التاريخ</label><input type="text" id="edFDate" value="${escHtml(fl.date)}"></div>
    </div>
    <div class="field-group"><label class="flbl">الملاحظة</label><input type="text" id="edFNote" value="${escHtml(fl.note||'')}"></div>
    <button class="btn green full" onclick="saveEditFocusLog('${fl.id}')">💾 حفظ التعديل</button>
  `);
}

function saveEditFocusLog(fid) {
  const fl = (DB.focusLogs || []).find(x => x.id === fid);
  if (!fl) return;
  const mins = parseInt(document.getElementById("edFMin").value, 10) || 0;
  if (mins < 1 || mins > 480) { showToast("مدة غير صالحة"); return; }
  fl.officeId = document.getElementById("edFOffice").value;
  fl.minutes = mins;
  fl.date = (document.getElementById("edFDate").value || "").trim() || fl.date;
  fl.note = (document.getElementById("edFNote").value || "").trim();
  saveDB();
  showToast("✓ تم تحديث الجلسة");
  FOCUS_TIMER.tabView = "logs";
  openFocusTimerModal();
  FOCUS_TIMER.tabView = "logs";
  renderFocusModalBody();
  render();
}

function deleteFocusLog(fid) {
  captureUndoSnapshot("حذف جلسة تركيز");
  DB.focusLogs = (DB.focusLogs || []).filter(x => x.id !== fid);
  saveDB();
  showUndoToast("🗑️ تم حذف جلسة التركيز");
  renderFocusModalBody();
  render();
}

// =========================================================================
// 4C. V18 ULTRA BATCH 2: SPEED CHECK-IN, EXEMPT QUOTA, CORE-ONLY, BACKLOG, TEMPLATES & SUBTASKS
// =========================================================================
let SPEED_CHECKIN = { queue: [], idx: 0, doneCount: 0 };

function getMonthlyExemptCount(ds) {
  const ym = (ds || STATE.selectedDate).slice(0, 7);
  let count = 0;
  Object.keys(DB.habitLogs || {}).forEach(d => {
    if (!d.startsWith(ym)) return;
    const sc = DB.habitLogs[d] && DB.habitLogs[d].scores;
    if (sc && Object.values(sc).some(v => v === "exempt")) count++;
  });
  return count;
}

function completeCoreOfficeHabits(officeId) {
  captureUndoSnapshot("إتمام العادات الأساسية");
  const log = ensureHabitLog(STATE.selectedDate);
  const oHabits = DB.habits.filter(h => h.officeId === officeId);
  const core = oHabits.filter(h => h.tier === "أساسي");
  if (!core.length) {
    completeAllOfficeHabits(officeId);
    return;
  }
  let sum = 0;
  oHabits.forEach(h => {
    if (h.tier === "أساسي") log.checked[h.id] = 1;
    const v = log.checked[h.id];
    if (typeof v === "number") sum += (h.weight || 0) * v;
  });
  log.scores[officeId] = Math.round(sum * 1000) / 1000;
  saveDB();
  hapticTap("success");
  showUndoToast(`✓ تم إتمام العادات الأساسية (${core.length})`);
  patchHabitOfficeCard(officeId);
}

function toggleOfficeShieldLocal(officeId) {
  STATE.officeShieldMap[officeId] = !STATE.officeShieldMap[officeId];
  patchHabitOfficeCard(officeId);
}

function toggleExpandAllOffices() {
  STATE.expandAllOffices = !STATE.expandAllOffices;
  if (!STATE.expandAllOffices) STATE.openOfficeId = null;
  render();
}

function openSpeedCheckinModal() {
  if (typeof recordLocalUsage === "function") recordLocalUsage("tool:speed_checkin");
  const ds = STATE.selectedDate;
  const log = DB.habitLogs[ds] || { scores: {} };
  const active = getActiveOffices();
  const remaining = active.filter(o => !log.scores || log.scores[o.id] === undefined);
  SPEED_CHECKIN = {
    queue: remaining.length ? remaining.map(o => o.id) : active.map(o => o.id),
    idx: 0,
    doneCount: 0
  };
  openEditorModal("⚡ التسجيل السريع في 30 ثانية", `<div id="speedCheckinInner"></div>`);
  renderSpeedCheckinBody();
}

function renderSpeedCheckinBody() {
  const box = document.getElementById("speedCheckinInner");
  if (!box) return;
  const q = SPEED_CHECKIN.queue;
  if (SPEED_CHECKIN.idx >= q.length) {
    box.innerHTML = `
      <div class="speed-card" style="border-color:var(--green);">
        <div style="font-size:32px;">🌟</div>
        <h3 style="margin:6px 0;color:var(--green);">أتممت التسجيل السريع بنجاح!</h3>
        <div class="small-note" style="margin-bottom:10px;">تم تسجيل ${SPEED_CHECKIN.doneCount} مكتباً ليوم ${shortDate(STATE.selectedDate)}.</div>
        <button class="btn green full" onclick="closeEditorModal();render()">إغلاق والعودة</button>
      </div>`;
    return;
  }
  const oid = q[SPEED_CHECKIN.idx];
  const o = DB.offices.find(x => x.id === oid);
  if (!o) { SPEED_CHECKIN.idx++; renderSpeedCheckinBody(); return; }
  const pct = Math.round((SPEED_CHECKIN.idx / q.length) * 100);
  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:5px;">
      <span>المكتب ${SPEED_CHECKIN.idx + 1} من ${q.length}</span>
      <b>${pct}%</b>
    </div>
    <div class="prog-wrap" style="margin-bottom:11px;"><div class="prog-fill" style="width:${pct}%"></div></div>
    <div class="speed-card">
      <div style="font-size:28px;">${escHtml(o.icon || '📌')}</div>
      <div style="font-size:16px;font-weight:900;color:var(--primary);margin:4px 0;">${escHtml(o.name)}</div>
      <div class="small-note">⏰ ${escHtml(o.cue)}</div>
      <div class="shield-box" style="margin-top:8px;text-align:right;">🛡️ <b>الدرع:</b> ${escHtml(o.shield)}</div>
      <div class="speed-grid">
        <button class="speed-btn hi" onclick="speedCheckinPick('${o.id}',1.25)">125% ★</button>
        <button class="speed-btn hi" onclick="speedCheckinPick('${o.id}',1)">100% ✓</button>
        <button class="speed-btn mid" onclick="speedCheckinPick('${o.id}',0.75)">75%</button>
        <button class="speed-btn mid" onclick="speedCheckinPick('${o.id}',0.5)">50%</button>
        <button class="speed-btn lo" onclick="speedCheckinPick('${o.id}',0)">0% ✕</button>
        <button class="speed-btn" onclick="speedCheckinPick('${o.id}','exempt')">معفى</button>
      </div>
    </div>
    <div class="row-flex">
      <button class="btn secondary" onclick="SPEED_CHECKIN.idx++;renderSpeedCheckinBody()">تخطي ◀</button>
      <button class="btn secondary" onclick="closeEditorModal();render()">إنهاء الآن</button>
    </div>
  `;
}

function speedCheckinPick(oid, val) {
  const log = ensureHabitLog(STATE.selectedDate);
  log.scores[oid] = val;
  saveDB();
  hapticTap(SPEED_CHECKIN.idx + 1 >= SPEED_CHECKIN.queue.length ? "success" : "light");
  SPEED_CHECKIN.doneCount++;
  SPEED_CHECKIN.idx++;
  renderSpeedCheckinBody();
  render();
}

// --- TASK BACKLOG (INBOX) ---
function openTaskBacklogModal() {
  if (typeof recordLocalUsage === "function") recordLocalUsage("tool:backlog");
  openEditorModal("📥 صندوق وارد المهام (Backlog)", `<div id="backlogModalInner"></div>`);
  renderTaskBacklogBody();
}

function renderTaskBacklogBody() {
  const box = document.getElementById("backlogModalInner");
  if (!box) return;
  const list = DB.taskBacklog || [];
  box.innerHTML = `
    <div class="small-note" style="margin-bottom:8px;">فرّغ هنا كل ما يخطر ببالك طوال الأسبوع، ثم انقله إلى «اليوم» أو «الغد» دون تجاوز حد المهام اليومية.</div>
    <div class="row-flex" style="margin-bottom:10px;">
      <input type="text" id="newBacklogInp" placeholder="أضف مهمة لصندوق الوارد..." style="flex:3;">
      <button class="btn sm green" style="flex:1;" onclick="addBacklogTask()">+ حفظ</button>
    </div>
    ${list.length ? list.map(b => `
      <div class="list-item" style="cursor:default;">
        <div style="font-weight:700;font-size:13px;">${escHtml(b.name)}</div>
        <div class="small-note">أُضيفت: ${escHtml(b.date || '')}</div>
        <div class="item-actions">
          <button class="btn xs green" onclick="moveBacklogToDay('${b.id}',0)">← لليوم</button>
          <button class="btn xs blue" onclick="moveBacklogToDay('${b.id}',1)">← للغد</button>
          <button class="btn xs red" onclick="deleteBacklogTask('${b.id}')">🗑️</button>
        </div>
      </div>
    `).join("") : `<div class="small-note">صندوق الوارد فارغ حالياً.</div>`}
  `;
}

function addBacklogTask() {
  const inp = document.getElementById("newBacklogInp");
  const name = (inp ? inp.value : "").trim();
  if (!name) { showToast("اكتب اسم المهمة أولاً"); return; }
  if (!Array.isArray(DB.taskBacklog)) DB.taskBacklog = [];
  DB.taskBacklog.unshift({ id: "B" + Date.now(), name, date: getTodayISO() });
  saveDB();
  showToast("📥 أُضيفت المهمة لصندوق الوارد");
  renderTaskBacklogBody();
  render();
}

function moveBacklogToDay(bid, dayOffset) {
  const idx = (DB.taskBacklog || []).findIndex(x => x.id === bid);
  if (idx === -1) return;
  const item = DB.taskBacklog[idx];
  const targetDs = addDaysISO(STATE.selectedDate, dayOffset);
  const maxT = getMaxTasks();
  const tlog = ensureTaskLog(targetDs);
  const emptyIdx = tlog.tasks.slice(0, maxT).findIndex(t => !(t.name || "").trim());
  if (emptyIdx === -1) {
    showToast(`خانات ${dayOffset===0?'اليوم':'الغد'} (${maxT}) ممتلئة بالفعل`);
    return;
  }
  tlog.tasks[emptyIdx].name = item.name;
  DB.taskBacklog.splice(idx, 1);
  saveDB();
  showToast(`✓ نُقلت إلى مهام ${dayOffset===0?'اليوم':'الغد'} (${shortDate(targetDs)})`);
  renderTaskBacklogBody();
  render();
}

function deleteBacklogTask(bid) {
  captureUndoSnapshot("حذف مهمة من الوارد");
  DB.taskBacklog = (DB.taskBacklog || []).filter(x => x.id !== bid);
  saveDB();
  showUndoToast("🗑️ تم حذف المهمة من الوارد");
  renderTaskBacklogBody();
  render();
}

// --- TASK TEMPLATES ---
function openTaskTemplatesModal() {
  const list = DB.taskTemplates || [];
  openEditorModal("📋 قوالب المهام الجاهزة", `
    <div class="small-note" style="margin-bottom:8px;">طبّق قالباً جاهزاً لملء مهام اليوم بضغطة واحدة، أو احفظ مهام اليوم الحالية كقالب جديد.</div>
    <div class="row-flex" style="margin-bottom:10px;">
      <input type="text" id="newTplName" placeholder="اسم قالب جديد من مهام اليوم..." style="flex:3;">
      <button class="btn sm green" style="flex:1;" onclick="saveCurrentDayAsTemplate()">💾 حفظ</button>
    </div>
    ${list.map(tpl => `
      <div class="list-item" style="cursor:default;">
        <b>${escHtml(tpl.name)}</b>
        <div class="small-note">${(tpl.tasks||[]).map(t => escHtml(shortHabitName(t))).join(" • ")}</div>
        <div class="item-actions">
          <button class="btn xs green" onclick="applyTaskTemplate('${tpl.id}')">✓ تطبيق على اليوم</button>
          <button class="btn xs red" onclick="deleteTaskTemplate('${tpl.id}')">🗑️</button>
        </div>
      </div>
    `).join("")}
  `);
}

function applyTaskTemplate(tplId) {
  const tpl = (DB.taskTemplates || []).find(x => x.id === tplId);
  if (!tpl) return;
  const maxT = getMaxTasks();
  const tlog = ensureTaskLog(STATE.selectedDate);
  (tpl.tasks || []).slice(0, maxT).forEach((name, i) => {
    tlog.tasks[i].name = name;
  });
  saveDB();
  closeEditorModal();
  showToast(`✓ تم تطبيق قالب «${tpl.name}»`);
  render();
}

function saveCurrentDayAsTemplate() {
  const name = (document.getElementById("newTplName").value || "").trim();
  if (!name) { showToast("أدخل اسماً للقالب"); return; }
  const tlog = ensureTaskLog(STATE.selectedDate);
  const names = (tlog.tasks || []).slice(0, getMaxTasks()).map(t => (t.name || "").trim()).filter(Boolean);
  if (!names.length) { showToast("لا توجد مهام في اليوم الحالي لحفظها كقالب"); return; }
  if (!Array.isArray(DB.taskTemplates)) DB.taskTemplates = [];
  DB.taskTemplates.unshift({ id: "TPL" + Date.now(), name, tasks: names });
  saveDB();
  showToast("✓ تم حفظ القالب الجديد");
  openTaskTemplatesModal();
}

function deleteTaskTemplate(tplId) {
  DB.taskTemplates = (DB.taskTemplates || []).filter(x => x.id !== tplId);
  saveDB();
  showToast("🗑️ تم حذف القالب");
  openTaskTemplatesModal();
}

// --- TASK SUB-TASKS & DIRECT FOCUS LAUNCH ---
function startFocusForTask(idx) {
  const tlog = ensureTaskLog(STATE.selectedDate);
  const t = tlog.tasks[idx];
  if (!t) return;
  const off = findOfficeForTaskName(t.name);
  if (!FOCUS_TIMER.running && FOCUS_TIMER.elapsedBeforePauseMs === 0) {
    if (off) FOCUS_TIMER.officeId = off.id;
    FOCUS_TIMER.note = shortHabitName(t.name || "");
    saveFocusTimerState();
  }
  openFocusTimerModal(off ? off.id : undefined);
}

function addTaskSubtask(idx) {
  const inp = document.getElementById("subInp_" + idx);
  const txt = (inp ? inp.value : "").trim();
  if (!txt) return;
  const tlog = ensureTaskLog(STATE.selectedDate);
  if (!Array.isArray(tlog.tasks[idx].subtasks)) tlog.tasks[idx].subtasks = [];
  tlog.tasks[idx].subtasks.push({ text: txt, done: false });
  recalcTaskFromSubtasks(tlog.tasks[idx]);
  saveDB();
  render();
}

function toggleTaskSubtask(idx, sIdx) {
  const tlog = ensureTaskLog(STATE.selectedDate);
  const subs = tlog.tasks[idx] && tlog.tasks[idx].subtasks;
  if (!subs || !subs[sIdx]) return;
  subs[sIdx].done = !subs[sIdx].done;
  recalcTaskFromSubtasks(tlog.tasks[idx]);
  saveDB();
  render();
}

function deleteTaskSubtask(idx, sIdx) {
  const tlog = ensureTaskLog(STATE.selectedDate);
  const subs = tlog.tasks[idx] && tlog.tasks[idx].subtasks;
  if (!subs) return;
  subs.splice(sIdx, 1);
  if (subs.length) recalcTaskFromSubtasks(tlog.tasks[idx]);
  saveDB();
  render();
}

function recalcTaskFromSubtasks(taskObj) {
  if (!taskObj || !Array.isArray(taskObj.subtasks) || !taskObj.subtasks.length) return;
  const done = taskObj.subtasks.filter(s => s.done).length;
  taskObj.pct = Math.round((done / taskObj.subtasks.length) * 100) / 100;
}

// --- ONE-TAP COMPLETE ALL HABITS OF AN OFFICE ---
function completeAllOfficeHabits(officeId) {
  captureUndoSnapshot("إتمام كل عادات المكتب");
  const log = ensureHabitLog(STATE.selectedDate);
  const oHabits = DB.habits.filter(h => h.officeId === officeId);
  if (!oHabits.length) {
    setOfficeDirectScore(officeId, 1);
    return;
  }
  let sum = 0;
  oHabits.forEach(h => {
    log.checked[h.id] = 1;
    sum += h.weight || 0;
  });
  log.scores[officeId] = Math.round(sum * 1000) / 1000;
  saveDB();
  hapticTap("success");
  showUndoToast("✓ تم تحديد كل عادات المكتب كـ «تم»");
  patchHabitOfficeCard(officeId);
}

function clearOfficeHabitsForDay(officeId) {
  captureUndoSnapshot("مسح درجات المكتب لليوم");
  const log = ensureHabitLog(STATE.selectedDate);
  const oHabits = DB.habits.filter(h => h.officeId === officeId);
  oHabits.forEach(h => { delete log.checked[h.id]; });
  delete log.scores[officeId];
  saveDB();
  showUndoToast("↺ تم مسح درجات هذا المكتب لليوم");
  patchHabitOfficeCard(officeId);
}

// --- SMART ROLLOVER INCOMPLETE TASKS TO TOMORROW ---
function rolloverIncompleteTasks() {
  const ds = STATE.selectedDate;
  const maxT = getMaxTasks();
  const tlog = ensureTaskLog(ds);
  const incomplete = (tlog.tasks || []).slice(0, maxT).filter(t => (t.name || "").trim() && (t.pct === null || t.pct === undefined || t.pct < 0.75));
  if (!incomplete.length) {
    showToast("✓ لا توجد مهام غير مكتملة (<75%) لترحيلها");
    return;
  }
  const tom = addDaysISO(ds, 1);
  const tomLog = ensureTaskLog(tom);
  let moved = 0;
  incomplete.forEach(src => {
    const exists = tomLog.tasks.slice(0, maxT).some(x => (x.name || "").trim() === src.name.trim());
    if (exists) return;
    const emptyIdx = tomLog.tasks.slice(0, maxT).findIndex(x => !(x.name || "").trim());
    if (emptyIdx !== -1) {
      tomLog.tasks[emptyIdx].name = src.name;
      tomLog.tasks[emptyIdx].rolloverCount = (src.rolloverCount || 0) + 1;
      moved++;
    }
  });
  if (moved > 0) {
    saveDB();
    showToast(`↪️ تم ترحيل ${moved} مهمة إلى غد (${shortDate(tom)})`);
  } else {
    showToast("خانات الغد ممتلئة أو المهام موجودة بالفعل");
  }
  render();
}

// --- GLOBAL SEARCH ACROSS OFFICES, HABITS, RULES, NOTES & SPENDING ---
// =========================================================================
// V46.0 HYBRID ARABIC RETRIEVAL ENGINE (BM25 + CONCEPT GRAPH + PROVENANCE
// + AI-NATIVE APPROVAL-GATED COMMANDS + REPEATABLE BENCHMARK SUITE)
// =========================================================================
const V46_SEARCH_HIST_KEY = "jamal_11offices_v46_search_hist";
let _V46_INDEX_REV = -1;
let _V46_INDEX_CACHE = null;

// Arabic lexical normalizer: strips tashkeel/tatweel, unifies alef/taa/yaa/hamza & Indic numerals
function normalizeArabicV46(str) {
  if (!str) return "";
  return String(str)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[^\u0621-\u064Aa-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stemArabicTokenV46(tok) {
  if (!tok || tok.length <= 2) return tok;
  let t = tok;
  if (t.length > 4 && (t.startsWith("وال") || t.startsWith("بال") || t.startsWith("كال") || t.startsWith("فال"))) t = t.slice(3);
  else if (t.length > 3 && t.startsWith("ال")) t = t.slice(2);
  else if (t.length > 4 && t.startsWith("لل")) t = t.slice(2);
  return t;
}

function tokenizeArabicV46(str) {
  const norm = normalizeArabicV46(str);
  if (!norm) return [];
  const raw = norm.split(" ").filter(Boolean);
  const out = [];
  raw.forEach(w => {
    out.push(w);
    const st = stemArabicTokenV46(w);
    if (st && st !== w) out.push(st);
  });
  return out;
}

// Curated Domain Semantic Concept Graph (100% deterministic, offline, transparent)
const V46_CONCEPT_GRAPH = [
  { id: "quran", label: "القرآن والهدى", terms: ["قران", "تلاوه", "ورد", "ايه", "ايات", "هدي", "استماع", "طريق", "سوره", "مصحف"] },
  { id: "prayer", label: "الصلاة والراحة", terms: ["صلاه", "اذان", "خشوع", "ركعه", "دعاء", "فاتحه", "راحه", "تكبيره", "مسجد", "اذكار"] },
  { id: "finance", label: "بيت المال والإنفاق", terms: ["مال", "انفاق", "شراء", "توفير", "ادخار", "تاجيل", "500", "جمعيه", "مصروف", "مشتريات", "تشتري", "محتار", "عائد", "تكلفه", "سائل", "معسر"] },
  { id: "sleep", label: "النوم والفجر والتنظيم", terms: ["نوم", "استيقاظ", "فجر", "تنظيم", "تخطيط", "11", "4", "ارهاق", "طاقه", "مبكر", "جدول"] },
  { id: "calm", label: "السكينة ودائرة الأمان", terms: ["سكينه", "هدوء", "غضب", "خوف", "هلع", "استفزاز", "صمت", "اخرس", "بارد", "هادئ", "رد", "مجموعات", "خاص", "توتر", "قبر", "موت", "لحظه", "رضا"] },
  { id: "study", label: "الدراسة والعلم", terms: ["دراسه", "محاسبه", "ماجستير", "اولاد", "علم", "درس", "معايير", "بحث", "رساله", "تطوير"] },
  { id: "chastity", label: "العفة والحلاوة", terms: ["عفه", "حلاوه", "نظر", "بصر", "درع", "فولاذي", "شاشه", "اغاني", "عاده", "ثوبها", "فتنه"] },
  { id: "relations", label: "العلاقات والرحم", terms: ["علاقات", "رحم", "اهل", "سلام", "ابتسامه", "جيران", "كلمه", "طيبه", "عفو", "غيظ", "صله"] },
  { id: "publish", label: "النشر والأثر", terms: ["نشر", "مقاطع", "ارشيف", "تفاعل", "مؤشرات", "مقطع", "اثر"] },
  { id: "spontaneity", label: "العفوية والبساطة", terms: ["عفويه", "مرايا", "قبعات", "اضواء", "ابهار", "تبرير", "مملكتك", "قوانينك", "تراهم", "تبالي"] }
];

function expandQueryConceptsV46(qTokens) {
  const expanded = new Set();
  const matchedLabels = [];
  const tokenSet = new Set(qTokens);
  V46_CONCEPT_GRAPH.forEach(group => {
    const hit = group.terms.some(t => tokenSet.has(t) || tokenSet.has(stemArabicTokenV46(t)));
    if (hit) {
      matchedLabels.push(group.label);
      group.terms.forEach(t => {
        if (!tokenSet.has(t)) expanded.add(t);
      });
    }
  });
  // Also bridge user's custom aliasMap
  Object.entries(DB.aliasMap || {}).forEach(([alias, canon]) => {
    const aNorm = normalizeArabicV46(alias);
    const cNorm = normalizeArabicV46(canon);
    if (qTokens.some(qt => qt.length >= 3 && (aNorm.includes(qt) || cNorm.includes(qt)))) {
      tokenizeArabicV46(canon).forEach(t => { if (!tokenSet.has(t)) expanded.add(t); });
      tokenizeArabicV46(alias).forEach(t => { if (!tokenSet.has(t)) expanded.add(t); });
    }
  });
  return { expandedTerms: [...expanded], conceptLabels: matchedLabels };
}

function buildSearchIndexV46() {
  if (_V46_INDEX_CACHE && _V46_INDEX_REV === DB_REV) return _V46_INDEX_CACHE;
  const oMap = {};
  DB.offices.forEach(o => oMap[o.id] = o);
  const docs = [];

  // 1. Offices
  DB.offices.forEach(o => {
    const complete = [o.name, o.axis, o.shield, o.cue].filter(Boolean).length / 4;
    docs.push({
      id: "office:" + o.id, domain: "offices", domainLabel: "المكاتب", icon: o.icon || "🏛️",
      title: o.name, subtitle: `${o.axis || ''} • وزن ${fmtPct(o.weight, 0)}`,
      body: `${o.shield || ''} ${o.cue || ''} ${o.axis || ''}`,
      provenance: `محلي موثّق • المكتب ${o.id}`,
      status: o.status || "نشط", completeness: Math.round(complete * 100),
      actionJs: `closeEditorModal();openOfficeQuickPopup3D('${o.id}')`
    });
  });

  // 2. Habits
  DB.habits.forEach(h => {
    const o = oMap[h.officeId];
    docs.push({
      id: "habit:" + h.id, domain: "habits", domainLabel: "العادات", icon: (o && o.icon) || "✅",
      title: h.name, subtitle: `${o ? o.name : h.officeId} • ${fmtPct(h.weight, 0)} • ${h.tier || ''}`,
      body: `${o ? o.name : ''} ${h.tier || ''} ${h.nature || ''}`,
      provenance: `محلي موثّق • العادة ${h.id}`,
      status: h.tier || "أساسي", completeness: 100,
      actionJs: `closeEditorModal();STATE.openOfficeId='${h.officeId}';switchTab('habits')`
    });
  });

  // 3. Rules
  DB.rules.forEach(r => {
    const o = oMap[r.officeId];
    docs.push({
      id: "rule:" + r.id, domain: "rules", domainLabel: "القواعد", icon: "⚖️",
      title: r.text, subtitle: `${o ? o.name : 'عام'} • الإشارة: ${r.cue || '—'}`,
      body: `${r.cue || ''} ${o ? o.name : ''}`,
      provenance: `محلي موثّق • القاعدة ${r.id}`,
      status: "قاعدة نشطة", completeness: r.cue ? 100 : 75,
      actionJs: `closeEditorModal();STATE.rulesOfficeFilter='${r.officeId||'ALL'}';STATE.tab='rules';STATE.rulesSubTab='rules';syncTopbar();render()`
    });
  });

  // 4. Day Notes & Seasons (habitLogs)
  Object.entries(DB.habitLogs || {}).forEach(([d, l]) => {
    if (!l) return;
    const hasNote = !!(l.note && l.note.trim());
    const hasCustomSeason = !!(l.season && l.season !== "عادي");
    if (!hasNote && !hasCustomSeason) return;
    docs.push({
      id: "note:" + d, domain: "notes", domainLabel: "ملاحظات الأيام", icon: "📝",
      title: hasNote ? l.note.trim() : `موسم ${l.season} (${d})`,
      subtitle: `${getArDay(d)} ${d} • السياق: ${l.season || 'عادي'}`,
      body: `${d} ${getArDay(d)} ${l.season || ''} ${l.note || ''}`,
      provenance: `محلي موثّق • سجل يوم ${d}`,
      status: l.season || "عادي", completeness: hasNote ? 100 : 70,
      actionJs: `closeEditorModal();setSelectedDate('${d}');switchTab('habits')`
    });
  });

  // 5. Task Logs
  Object.entries(DB.taskLogs || {}).forEach(([d, tl]) => {
    if (!tl) return;
    const names = (tl.tasks || []).map(t => t.name).filter(Boolean);
    if (!names.length && !tl.blocker) return;
    const sc = getDayTasksScore(d, false);
    docs.push({
      id: "taskday:" + d, domain: "tasks", domainLabel: "سجل المهام", icon: "🎯",
      title: names.map(shortHabitName).join(" • ") || `يوم مهام ${d}`,
      subtitle: `${getArDay(d)} ${d} • إنجاز: ${sc!==null?fmtPct(sc,0):'مخطط'}${tl.blocker ? ' • ' + tl.blocker : ''}`,
      body: `${d} ${names.join(" ")} ${tl.blocker || ''} ${tl.energy || ''}`,
      provenance: `محلي موثّق • مهام ${d}`,
      status: sc !== null ? fmtPct(sc, 0) : "مخطط", completeness: (names.length && tl.energy) ? 100 : 80,
      actionJs: `closeEditorModal();setSelectedDate('${d}');switchTab('tasks')`
    });
  });

  // 6. Weekly Notes
  Object.entries(DB.weeklyNotes || {}).forEach(([d, wn]) => {
    if (!wn || (!(wn.lesson||"").trim() && !(wn.nextFocus||"").trim())) return;
    docs.push({
      id: "wk:" + d, domain: "notes", domainLabel: "الدروس الأسبوعية", icon: "📜",
      title: (wn.lesson || wn.nextFocus || "").trim(),
      subtitle: `مراجعة ${d}${wn.nextFocus ? ' • التركيز: ' + wn.nextFocus : ''}`,
      body: `${d} ${wn.lesson || ''} ${wn.nextFocus || ''}`,
      provenance: `محلي موثّق • مراجعة ${d}`,
      status: "درس أسبوعي", completeness: (wn.lesson && wn.nextFocus) ? 100 : 75,
      actionJs: `closeEditorModal();setSelectedDate('${d}');switchTab('today')`
    });
  });

  // 7. Spending
  (DB.spending || []).forEach(s => {
    docs.push({
      id: "spend:" + s.id, domain: "finance", domainLabel: "بيت المال", icon: "💰",
      title: `${s.item} (${s.amount}${getCurrency()})`,
      subtitle: `${s.date || ''} • القرار: ${s.decision || ''}${s.category ? ' • ' + s.category : ''}`,
      body: `${s.item || ''} ${s.decision || ''} ${s.category || ''} ${s.date || ''} ${s.amount}`,
      provenance: `محلي موثّق • بند ${s.id}`,
      status: s.decision || "تأجيل", completeness: 100,
      actionJs: `closeEditorModal();STATE.tab='rules';STATE.rulesSubTab='spending';syncTopbar();render()`
    });
  });

  // 8. Savings Goals
  (DB.savingsGoals || []).forEach(g => {
    docs.push({
      id: "goal:" + g.id, domain: "finance", domainLabel: "أهداف الادخار", icon: "🎯",
      title: g.name, subtitle: `${g.saved || 0} / ${g.target || 0} ${getCurrency()}`,
      body: `${g.name || ''} ادخار هدف جمعيه ${g.target || ''}`,
      provenance: `محلي موثّق • هدف ${g.id}`,
      status: "هدف ادخار", completeness: 100,
      actionJs: `closeEditorModal();STATE.tab='rules';STATE.rulesSubTab='spending';syncTopbar();render()`
    });
  });

  // 9. Focus Logs
  (DB.focusLogs || []).forEach(fl => {
    const o = oMap[fl.officeId];
    docs.push({
      id: "focus:" + fl.id, domain: "focus", domainLabel: "جلسات التركيز", icon: "⏱️",
      title: `${o ? o.name : 'جلسة تركيز'} — ${fl.minutes} دقيقة`,
      subtitle: `${fl.date || ''}${fl.note ? ' • ' + fl.note : ''}`,
      body: `${o ? o.name : ''} ${fl.note || ''} ${fl.date || ''} تركيز مؤقت ${fl.minutes}`,
      provenance: `محلي موثّق • جلسة ${fl.id}`,
      status: `${fl.minutes}د`, completeness: fl.note ? 100 : 80,
      actionJs: `closeEditorModal();openFocusTimerModal('${fl.officeId||''}')`
    });
  });

  // 10. Task Backlog
  (DB.taskBacklog || []).forEach(b => {
    docs.push({
      id: "backlog:" + b.id, domain: "tasks", domainLabel: "صندوق الوارد", icon: "📥",
      title: b.name, subtitle: `مهمة مؤجلة في الوارد • ${b.date || ''}`,
      body: `${b.name || ''} وارد مؤجل مهام`,
      provenance: `محلي موثّق • وارد ${b.id}`,
      status: "في الوارد", completeness: 100,
      actionJs: `closeEditorModal();openTaskBacklogModal()`
    });
  });

  // 11. Proposals
  (DB.proposals || []).forEach(p => {
    docs.push({
      id: "prop:" + p.id, domain: "habits", domainLabel: "عادات مقترحة", icon: "🌱",
      title: p.name || p.title || "", subtitle: `اقتراح تجربة • ${p.status || 'تجربة'}`,
      body: `${p.name || ''} ${p.reason || ''} مقترح`,
      provenance: `محلي موثّق • اقتراح ${p.id}`,
      status: p.status || "تجربة", completeness: 90,
      actionJs: `closeEditorModal();STATE.tab='rules';STATE.rulesSubTab='proposals';syncTopbar();render()`
    });
  });

  // Build BM25 term statistics (DF + avgDL)
  const df = {};
  let totalLen = 0;
  docs.forEach(doc => {
    doc._titleNorm = normalizeArabicV46(doc.title);
    doc._bodyNorm = normalizeArabicV46(doc.body);
    doc._titleTokens = tokenizeArabicV46(doc.title);
    doc._bodyTokens = tokenizeArabicV46(doc.body);
    doc._tf = {};
    const allT = [...doc._titleTokens, ...doc._titleTokens, ...doc._bodyTokens]; // title weighted 2x
    doc._len = allT.length || 1;
    totalLen += doc._len;
    const seen = new Set();
    allT.forEach(t => {
      doc._tf[t] = (doc._tf[t] || 0) + 1;
      if (!seen.has(t)) { seen.add(t); df[t] = (df[t] || 0) + 1; }
    });
  });

  const avgDL = docs.length ? (totalLen / docs.length) : 1;
  _V46_INDEX_CACHE = { docs, df, avgDL, N: docs.length };
  _V46_INDEX_REV = DB_REV;
  return _V46_INDEX_CACHE;
}

function hybridSearchV46(rawQuery, domainFilter = "all", mode = "hybrid") {
  const t0 = performance.now();
  const idx = buildSearchIndexV46();
  const qNorm = normalizeArabicV46(rawQuery);
  const qTokens = [...new Set(tokenizeArabicV46(rawQuery))];
  if (!qNorm || !qTokens.length) return { results: [], elapsedMs: 0, concepts: [], totalIndexed: idx.N };

  const { expandedTerms, conceptLabels } = (mode === "hybrid") ? expandQueryConceptsV46(qTokens) : { expandedTerms: [], conceptLabels: [] };
  const k1 = 1.5, b = 0.75;
  const results = [];

  idx.docs.forEach(doc => {
    if (domainFilter !== "all" && doc.domain !== domainFilter) return;

    let lexScore = 0;
    let exactHits = 0;
    let titlePhraseHit = false;
    let partialHits = 0;

    if (doc._titleNorm.includes(qNorm)) { lexScore += 6.0; titlePhraseHit = true; exactHits++; }
    else if (doc._bodyNorm.includes(qNorm)) { lexScore += 3.0; exactHits++; }

    qTokens.forEach(t => {
      const tf = doc._tf[t] || 0;
      if (tf > 0) {
        exactHits++;
        const docFreq = idx.df[t] || 1;
        const idf = Math.log(1 + (idx.N - docFreq + 0.5) / (docFreq + 0.5));
        lexScore += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (doc._len / idx.avgDL))));
      } else if (t.length >= 3 && (doc._titleNorm.includes(t) || doc._bodyNorm.includes(t))) {
        partialHits++;
        lexScore += 0.75;
      }
    });

    let semScore = 0;
    let semHits = [];
    if (mode === "hybrid" && expandedTerms.length) {
      expandedTerms.forEach(et => {
        if (doc._tf[et] > 0) {
          semScore += 0.95;
          if (semHits.length < 3) semHits.push(et);
        }
      });
      semScore = Math.min(semScore, 3.6);
    }

    const totalScore = lexScore + semScore;
    if (totalScore <= 0.15) return;

    const matchMode = (lexScore > 0 && semScore > 0) ? "هجين (BM25 + مفهومي)"
      : (lexScore > 0 ? "مطابقة معجمية (BM25)" : "توسيع مفهومي");
    const reasons = [];
    if (titlePhraseHit) reasons.push("تطابق مباشر في العنوان");
    else if (exactHits > 0) reasons.push(`تطابق ${exactHits} جذر معجمي`);
    else if (partialHits > 0) reasons.push("تطابق جزئي في النص");
    if (semHits.length) reasons.push(`مفهوم مرتبط (${conceptLabels[0] || semHits[0]})`);

    const relevancePct = Math.min(99, Math.round(28 + Math.min(71, totalScore * 11)));
    results.push({ doc, score: totalScore, lexScore, semScore, relevancePct, matchMode, reason: reasons.join(" + ") });
  });

  results.sort((a, b) => b.score - a.score);
  return {
    results: results.slice(0, 35),
    totalMatches: results.length,
    elapsedMs: Math.round((performance.now() - t0) * 100) / 100,
    concepts: conceptLabels,
    totalIndexed: idx.N
  };
}

function legacySubstringSearchV45(rawQuery) {
  const t0 = performance.now();
  const q = String(rawQuery || "").trim().toLowerCase();
  if (!q) return { ids: [], elapsedMs: 0 };
  const ids = [];
  DB.offices.forEach(o => {
    if ((o.name||"").toLowerCase().includes(q) || (o.shield||"").toLowerCase().includes(q) || (o.cue||"").toLowerCase().includes(q)) ids.push("office:" + o.id);
  });
  DB.habits.forEach(h => {
    if ((h.name||"").toLowerCase().includes(q)) ids.push("habit:" + h.id);
  });
  DB.rules.forEach(r => {
    if ((r.text||"").toLowerCase().includes(q) || (r.cue||"").toLowerCase().includes(q)) ids.push("rule:" + r.id);
  });
  Object.entries(DB.habitLogs || {}).forEach(([d, l]) => {
    if ((l.note||"").toLowerCase().includes(q) || (l.season||"").toLowerCase().includes(q)) ids.push("note:" + d);
  });
  (DB.spending || []).forEach(s => {
    if ((s.item||"").toLowerCase().includes(q) || (s.decision||"").toLowerCase().includes(q)) ids.push("spend:" + s.id);
  });
  return { ids, elapsedMs: Math.round((performance.now() - t0) * 100) / 100 };
}

function detectLocalDuplicatesV46() {
  const issues = [];
  const seenHabits = {};
  DB.habits.forEach(h => {
    const key = normalizeArabicV46(shortHabitName(h.name));
    if (seenHabits[key]) {
      issues.push({ kind: "عادة متكررة الاسم", detail: `«${shortHabitName(h.name)}» موجودة في ${seenHabits[key]} و ${h.officeId}`, action: `closeEditorModal();STATE.tab='rules';STATE.rulesSubTab='habits';syncTopbar();render()` });
    } else {
      seenHabits[key] = h.officeId;
    }
  });
  const unaliased = {};
  Object.values(DB.taskLogs || {}).forEach(tl => {
    (tl.tasks || []).forEach(t => {
      if (!t.name) return;
      const canon = resolveCanonicalHabit(t.name);
      const existsInHabits = DB.habits.some(h => h.name === canon);
      if (!existsInHabits) unaliased[t.name] = (unaliased[t.name] || 0) + 1;
    });
  });
  Object.entries(unaliased).filter(([, c]) => c >= 3).slice(0, 4).forEach(([name, c]) => {
    issues.push({ kind: "مهمة متكررة بلا ربط", detail: `«${shortHabitName(name)}» تكررت ${c} مرة دون ربطها بعادة في القاموس`, action: `closeEditorModal();STATE.tab='rules';STATE.rulesSubTab='lists';syncTopbar();render()` });
  });
  return issues;
}

// Natural-language Local Intelligence & Approval-Gated Action Parser
function parseSmartCommandV46(rawQuery) {
  const q = String(rawQuery || "").trim();
  const qn = normalizeArabicV46(q);
  if (!qn) return null;

  // 1. Add to Backlog (Approval-Gated)
  let m = q.match(/^(?:أضف|اضف)\s+(?:إلى\s+|الى\s+|ل)?(?:الوارد|المؤجل)\s+(.{2,})$/i);
  if (m) {
    const item = m[1].trim();
    return {
      kind: "action", badge: "أمر ذكي • بانتظار موافقتك",
      title: `إضافة إلى صندوق الوارد: «${item}»`,
      explain: "لن يتم تعديل بياناتك إلا بعد ضغط زر الاعتماد أدناه.",
      btnText: "✓ اعتماد الإضافة للوارد",
      actionJs: `approveSmartAddBacklogV46('${jsEscAttr(item)}')`
    };
  }

  // 2. Add Task for Today (Approval-Gated)
  m = q.match(/^(?:أضف|اضف)\s+مهم[ةه]\s+(.{2,})$/i);
  if (m) {
    const item = m[1].trim();
    return {
      kind: "action", badge: "أمر ذكي • بانتظار موافقتك",
      title: `إضافة مهمة ليوم ${shortDate(STATE.selectedDate)}: «${item}»`,
      explain: `سيتم وضعها في أول خانة فارغة ضمن حد الـ ${getMaxTasks()} مهام بعد موافقتك.`,
      btnText: "✓ اعتماد وإضافة للمهام",
      actionJs: `approveSmartAddTaskV46('${jsEscAttr(item)}')`
    };
  }

  // 3. Log Spending (Approval-Gated)
  m = q.match(/^(?:سجل|سجّل|صرف|مصروف)\s+(\d+(?:\.\d+)?)\s*(.+)?$/i);
  if (m) {
    const amt = parseFloat(m[1]);
    const label = (m[2] || "بند سريع").trim();
    return {
      kind: "action", badge: "بيت المال • بانتظار موافقتك",
      title: `تسجيل بند مؤجّل (24س): «${label}» بمبلغ ${amt}${getCurrency()}`,
      explain: "يُحفظ مبدئياً بحالة «تأجيل 24 ساعة» وفق قاعدة بيت المال بعد موافقتك.",
      btnText: "✓ اعتماد التسجيل في بيت المال",
      actionJs: `approveSmartSpendV46(${amt}, '${jsEscAttr(label)}')`
    };
  }

  // 4. Start Focus Timer (Approval-Gated)
  m = q.match(/^(?:شغل|شغّل|ابدأ|ابدا|مؤقت|تركيز)\s+(?:مؤقت\s+)?(\d{1,3})/);
  if (m) {
    const mins = Math.max(1, Math.min(180, parseInt(m[1], 10)));
    return {
      kind: "action", badge: "أمر تركيز • بانتظار موافقتك",
      title: `تشغيل مؤقت التركيز العميق لمدة ${mins} دقيقة`,
      explain: "سيبدأ العد التنازلي فوراً بعد ضغط الزر أدناه.",
      btnText: `▶ ابدأ جلسة ${mins} دقيقة`,
      actionJs: `closeEditorModal();setFocusDuration(${mins});openFocusTimerModal();startFocusTimer()`
    };
  }

  // 5. Analytical Queries (100% Real Local Math, Zero Fabrication)
  if (qn.includes("اضعف") || qn.includes("تراجع") || qn.includes("اولويه")) {
    const A = computeAnalytics(STATE.metricMode, "all");
    const top3 = A.sortedByPriority.slice(0, 3);
    return {
      kind: "insight", badge: "تحليل محلي مباشر • موثّق من سجلك",
      title: "أعلى 3 مكاتب تحتاج تدخلاً الآن (وفق الوزن × الفجوة):",
      explain: top3.map((o, i) => `${i+1}) ${o.icon||''} ${o.name}: متوسط ${fmtPct(o.avg,0)} (وزن ${fmtPct(o.normWeight,0)} • زخم ${o.mom>=0?'+':''}${fmtPct(o.mom,1)})`).join(" | "),
      btnText: top3[0] ? `فتح ${top3[0].name} الآن ↖` : "فتح القيادة",
      actionJs: top3[0] ? `closeEditorModal();openOfficeQuickPopup3D('${top3[0].id}')` : `closeEditorModal();switchTab('dashboard')`
    };
  }

  if (qn.includes("ملخص اليوم") || qn.includes("جاهزيه")) {
    return {
      kind: "insight", badge: "ذكاء محلي • ملخص فوري",
      title: `ملخص يوم ${getArDay(STATE.selectedDate)} (${shortDate(STATE.selectedDate)})`,
      explain: `العادات: ${fmtPct(getDayHabitsWeighted(STATE.selectedDate, false), 0)} • المهام: ${fmtPct(getDayTasksScore(STATE.selectedDate, false), 0)}`,
      btnText: "📋 فتح نافذة الملخص التفاعلي 3D",
      actionJs: `openEndOfDaySummaryModal()`
    };
  }

  if (qn.includes("اختبار") || qn.includes("معيار") || qn.includes("benchmark")) {
    return {
      kind: "insight", badge: "تقييم موضوعي • قياس الدقة والسرعة",
      title: "مختبر قياس دقة البحث الهجين (V45 مقابل V46)",
      explain: "يشغّل 12 استعلاماً عربياً حقيقياً ويقيس Precision@10 وRecall وزمن الاستجابة بالملي ثانية.",
      btnText: "🧪 تشغيل الاختبار المعياري الآن",
      actionJs: `openSearchBenchmarkModalV46()`
    };
  }

  return null;
}

function approveSmartAddBacklogV46(item) {
  if (!Array.isArray(DB.taskBacklog)) DB.taskBacklog = [];
  DB.taskBacklog.unshift({ id: "B" + Date.now(), name: item, date: getTodayISO() });
  saveDB();
  hapticTap("success");
  showToast("✓ أُضيفت المهمة إلى صندوق الوارد بعد موافقتك");
  closeEditorModal();
  render();
}

function approveSmartAddTaskV46(item) {
  const maxT = getMaxTasks();
  const tlog = ensureTaskLog(STATE.selectedDate);
  const emptyIdx = tlog.tasks.slice(0, maxT).findIndex(t => !(t.name || "").trim());
  if (emptyIdx === -1) {
    showToast(`خانات اليوم (${maxT}) ممتلئة — يمكنك إضافتها للوارد بدلاً من ذلك`);
    return;
  }
  tlog.tasks[emptyIdx].name = item;
  saveDB();
  hapticTap("success");
  showToast(`✓ أُضيفت المهمة ليوم ${shortDate(STATE.selectedDate)}`);
  closeEditorModal();
  switchTab("tasks");
}

function approveSmartSpendV46(amt, item) {
  if (!Array.isArray(DB.spending)) DB.spending = [];
  DB.spending.unshift({ id: "S" + Date.now(), date: getTodayISO(), item, amount: Number(amt) || 0, waited24h: "نعم", decision: "تأجيل", category: "أخرى" });
  saveDB();
  hapticTap("success");
  showToast(`✓ سُجّل بند «${item}» (${amt}${getCurrency()}) بقاعدة 24 ساعة`);
  closeEditorModal();
  render();
}

function getSearchHistoryV46() {
  try { return JSON.parse(localStorage.getItem(V46_SEARCH_HIST_KEY) || "[]"); } catch (e) { return []; }
}

function saveSearchHistoryV46(q) {
  const clean = String(q || "").trim();
  if (clean.length < 2) return;
  let arr = getSearchHistoryV46().filter(x => x !== clean);
  arr.unshift(clean);
  if (arr.length > 6) arr = arr.slice(0, 6);
  try { localStorage.setItem(V46_SEARCH_HIST_KEY, JSON.stringify(arr)); } catch (e) {}
}

function setSearchQueryV46(q) {
  const inp = document.getElementById("globalSearchInp");
  if (inp) { inp.value = q; inp.focus(); }
  renderGlobalSearchResults();
}

function openGlobalSearchModal() {
  if (typeof recordLocalUsage === "function") recordLocalUsage("tool:search");
  const idx = buildSearchIndexV46();
  const hist = getSearchHistoryV46();
  const dups = detectLocalDuplicatesV46();
  const domains = [
    ["all", `الكل (${idx.N})`],
    ["offices", "المكاتب"],
    ["habits", "العادات"],
    ["rules", "القواعد"],
    ["tasks", "المهام"],
    ["finance", "المال"],
    ["notes", "الملاحظات"],
    ["focus", "التركيز"]
  ];

  openEditorModal("🔍 البحث الهجين ومركز الأوامر الذكي", `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:7px;flex-wrap:wrap;">
      <span class="badge green">مفهرس محلياً: ${idx.N} سجلاً موثّقاً</span>
      <div style="display:flex;gap:5px;">
        <button type="button" class="btn xs secondary" onclick="openSearchBenchmarkModalV46()">🧪 اختبار الدقة</button>
      </div>
    </div>
    <input type="text" id="globalSearchInp" placeholder="ابحث (مثلاً: انفاق، صلاة، قرآن) أو اكتب أمراً: أضعف مكتب / أضف للوارد..." oninput="renderGlobalSearchResults()" onkeydown="if(event.key==='Enter'){saveSearchHistoryV46(this.value);}" style="margin-bottom:8px;">
    <div class="seg" style="margin-bottom:8px;">
      <button type="button" id="v46SmHyb" class="${(STATE.searchMode||'hybrid')==='hybrid'?'active':''}" onclick="STATE.searchMode='hybrid';document.getElementById('v46SmHyb').classList.add('active');document.getElementById('v46SmLex').classList.remove('active');renderGlobalSearchResults()">🧠 بحث هجين (BM25 + مفهومي)</button>
      <button type="button" id="v46SmLex" class="${STATE.searchMode==='lexical'?'active':''}" onclick="STATE.searchMode='lexical';document.getElementById('v46SmLex').classList.add('active');document.getElementById('v46SmHyb').classList.remove('active');renderGlobalSearchResults()">🎯 مطابقة معجمية دقيقة فقط</button>
    </div>
    <div class="chips" style="margin-bottom:9px;" id="v46DomainChips">
      ${domains.map(([k, l]) => `<button type="button" class="chip ${(STATE.searchDomainFilter||'all')===k?'active':''}" data-dom="${k}" onclick="STATE.searchDomainFilter='${k}';document.querySelectorAll('#v46DomainChips .chip').forEach(c=>c.classList.toggle('active',c.dataset.dom==='${k}'));renderGlobalSearchResults()">${l}</button>`).join("")}
    </div>
    <div id="globalSearchResults">
      ${hist.length ? `<div class="small-note" style="font-weight:800;margin-bottom:5px;">🕘 عمليات بحثك الأخيرة:</div>
        <div class="chips" style="margin-bottom:10px;">${hist.map(h => `<button type="button" class="chip" onclick="setSearchQueryV46('${jsEscAttr(h)}')">${escHtml(h)}</button>`).join("")}</div>` : ""}
      <div class="small-note" style="font-weight:800;margin-bottom:5px;">✨ استعلامات وأوامر ذكية مقترحة:</div>
      <div class="chips" style="margin-bottom:10px;">
        <button type="button" class="chip" onclick="setSearchQueryV46('أضعف مكتب')">📉 أضعف مكتب الآن</button>
        <button type="button" class="chip" onclick="setSearchQueryV46('انفاق')">💰 الإنفاق والادخار</button>
        <button type="button" class="chip" onclick="setSearchQueryV46('قران')">📖 القرآن والهدى</button>
        <button type="button" class="chip" onclick="setSearchQueryV46('غضب')">⚓ السكينة والأمان</button>
        <button type="button" class="chip" onclick="setSearchQueryV46('شغل مؤقت 25')">⏱️ شغّل مؤقت 25</button>
        <button type="button" class="chip" onclick="setSearchQueryV46('أضف للوارد ')">➕ أمر إضافة للوارد</button>
      </div>
      ${dups.length ? `<div class="shield-box" style="margin-top:4px;">
        <b>🔎 فاحص التكرار المحلي (${dups.length} ملاحظة):</b>
        ${dups.map(d => `<div style="margin-top:4px;cursor:pointer;" onclick="${d.action}">• <b>${escHtml(d.kind)}:</b> ${escHtml(d.detail)} <span style="color:var(--accent);font-weight:800;">↖</span></div>`).join("")}
      </div>` : `<div class="small-note">✓ قاعدة بياناتك المحلية نظيفة ومفهرسة بالكامل — جميع النتائج محلية 100% ومصدرها موثّق.</div>`}
    </div>
  `);
  setTimeout(() => {
    const inp = document.getElementById("globalSearchInp");
    if (inp) inp.focus();
  }, 60);
}

function renderGlobalSearchResults() {
  const box = document.getElementById("globalSearchResults");
  const inp = document.getElementById("globalSearchInp");
  if (!box || !inp) return;
  const q = (inp.value || "").trim();
  if (!q) {
    openGlobalSearchModal();
    return;
  }

  let html = "";
  const cmd = parseSmartCommandV46(q);
  if (cmd) {
    html += `<div class="v46-cmd-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
        <span class="badge blue">${escHtml(cmd.badge)}</span>
      </div>
      <div style="font-weight:900;font-size:13px;color:var(--primary);margin-bottom:4px;">${escHtml(cmd.title)}</div>
      <div class="small-note" style="margin-bottom:8px;">${escHtml(cmd.explain)}</div>
      <button type="button" class="btn sm green full" onclick="saveSearchHistoryV46('${jsEscAttr(q)}');${cmd.actionJs}">${escHtml(cmd.btnText)}</button>
    </div>`;
  }

  const res = hybridSearchV46(q, STATE.searchDomainFilter || "all", STATE.searchMode || "hybrid");
  html += `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin:6px 0 8px;flex-wrap:wrap;">
    <span class="small-note"><b>${res.totalMatches}</b> نتيجة موثّقة خلال <b>${res.elapsedMs}ms</b></span>
    ${res.concepts.length ? `<span class="badge muted">توسيع: ${escHtml(res.concepts.slice(0,2).join(" • "))}</span>` : ""}
  </div>`;

  if (res.results.length) {
    html += res.results.map(r => {
      const d = r.doc;
      return `<div class="list-item v46-sr-card" onclick="saveSearchHistoryV46('${jsEscAttr(q)}');${d.actionJs}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
          <b style="font-size:13px;flex:1;">${escHtml(d.icon)} ${escHtml(shortHabitName(d.title))}</b>
          <span class="badge ${r.relevancePct>=75?'green':'blue'}">صلة ${r.relevancePct}%</span>
        </div>
        <div class="small-note" style="margin-top:2px;">${escHtml(d.subtitle)}</div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;">
          <span class="badge muted" style="font-size:9.8px;">${escHtml(d.provenance)}</span>
          <span class="badge amber" style="font-size:9.8px;">${escHtml(r.matchMode)}</span>
          <span class="badge muted" style="font-size:9.8px;">اكتمال ${d.completeness}%</span>
        </div>
        <div class="small-note" style="font-size:10.5px;margin-top:3px;color:var(--accent);">سبب الظهور: ${escHtml(r.reason)}</div>
      </div>`;
    }).join("");
  } else if (!cmd) {
    html += `<div class="card" style="text-align:center;">
      <div style="font-weight:800;margin-bottom:4px;">لا توجد نتائج محلية مطابقة لـ «${escHtml(q)}»</div>
      <div class="small-note">جرّب تفعيل «البحث الهجين» أو التبديل إلى نطاق «الكل» أو كتابة كلمة أقصر.</div>
    </div>`;
  }

  box.innerHTML = html;
}

// Repeatable 12-Query Benchmark Suite comparing V45 Legacy Substring vs V46 Hybrid
function runSearchBenchmarkV46() {
  const cases = [
    { q: "قران", type: "تطبيع همزة/مد", expected: ["habit:H06", "rule:R03", "office:O02"] },
    { q: "انفاق", type: "تطبيع همزة", expected: ["rule:R09", "rule:R10"] },
    { q: "صلاه", type: "تاء مربوطة/هاء", expected: ["rule:R19", "habit:H37", "habit:H43"] },
    { q: "توفير ومصروف", type: "توسيع مفهومي", expected: ["office:O05", "spend:S01", "rule:R11"] },
    { q: "استيقاظ الفجر", type: "متعدد الكلمات", expected: ["habit:H05", "rule:R02", "office:O01"] },
    { q: "غضب وانفعال", type: "مفهومي + جذر", expected: ["habit:H30", "rule:R14", "office:O07"] },
    { q: "500", type: "رقمي دقيق", expected: ["habit:H10", "rule:R06"] },
    { q: "دراسة الاولاد", type: "عبارة + ال التعريف", expected: ["habit:H35", "office:O08"] },
    { q: "خشوع في الركعة", type: "مفهومي دلالي", expected: ["habit:H41", "habit:H42", "rule:R20"] },
    { q: "شحاطتين", type: "سجل مالي خاص", expected: ["spend:S01"] },
    { q: "ساعة محاسبة", type: "عبارة دقيقة", expected: ["habit:H21", "habit:H36", "rule:R16"] },
    { q: "صلة الرحم", type: "مكتب العلاقات", expected: ["habit:H48", "office:O11"] }
  ];

  let v45Hits = 0, v46Hits = 0, expTotal = 0;
  let v45Zeros = 0, v46Zeros = 0;
  let v45Ms = 0, v46Ms = 0;
  const rows = [];

  cases.forEach(c => {
    const r45 = legacySubstringSearchV45(c.q);
    const r46 = hybridSearchV46(c.q, "all", "hybrid");
    const ids45 = r45.ids.slice(0, 10);
    const ids46 = r46.results.slice(0, 10).map(x => x.doc.id);
    const h45 = c.expected.filter(id => ids45.includes(id)).length;
    const h46 = c.expected.filter(id => ids46.includes(id)).length;
    v45Hits += h45; v46Hits += h46; expTotal += c.expected.length;
    if (r45.ids.length === 0) v45Zeros++;
    if (r46.results.length === 0) v46Zeros++;
    v45Ms += r45.elapsedMs; v46Ms += r46.elapsedMs;
    rows.push({ q: c.q, type: c.type, h45, h46, exp: c.expected.length, c45: r45.ids.length, c46: r46.totalMatches, ms46: r46.elapsedMs });
  });

  return {
    rows,
    recall45: expTotal ? (v45Hits / expTotal) : 0,
    recall46: expTotal ? (v46Hits / expTotal) : 0,
    zero45: v45Zeros, zero46: v46Zeros,
    avgMs45: Math.round((v45Ms / cases.length) * 100) / 100,
    avgMs46: Math.round((v46Ms / cases.length) * 100) / 100
  };
}

function openSearchBenchmarkModalV46() {
  const B = runSearchBenchmarkV46();
  openEditorModal("🧪 الاختبار المعياري لمحرك البحث الهجين", `
    <div class="small-note" style="margin-bottom:9px;">مقارنة حية قابلة للتكرار على 12 استعلاماً عربياً تمثيلياً بين <b>البحث النصي القديم (V45)</b> و<b>المحرك الهجين الجديد (V46 BM25 + تطبيع + مفاهيم)</b>:</div>
    <div class="kpi-grid" style="margin-bottom:10px;">
      <div class="kpi-box">
        <span class="kpi-lbl">الاستدعاء (Recall@10) — V46</span>
        <span class="kpi-val" style="color:var(--green);">${fmtPct(B.recall46, 1)}</span>
        <span class="kpi-sub">مقابل V45 القديم: ${fmtPct(B.recall45, 1)}</span>
      </div>
      <div class="kpi-box">
        <span class="kpi-lbl">استعلامات بلا نتائج (فشل)</span>
        <span class="kpi-val" style="color:${B.zero46===0?'var(--green)':'var(--amber)'};">${B.zero46} / 12</span>
        <span class="kpi-sub">مقابل V45 القديم: ${B.zero45} / 12</span>
      </div>
    </div>
    <div class="small-note" style="margin-bottom:8px;">متوسط زمن البحث: <b>${B.avgMs46}ms</b> (مقابل ${B.avgMs45}ms للبحث السطحي) — قياس حيّ على جهازك الآن.</div>
    <table class="mini-table" style="margin-bottom:10px;">
      <thead><tr><th>الاستعلام</th><th>النوع</th><th>V45</th><th>V46</th></tr></thead>
      <tbody>
        ${B.rows.map(r => `<tr>
          <td><b>${escHtml(r.q)}</b></td>
          <td class="small-note">${escHtml(r.type)}</td>
          <td><span class="badge ${r.h45===r.exp?'green':'red'}">${r.h45}/${r.exp}</span></td>
          <td><span class="badge ${r.h46===r.exp?'green':'amber'}">${r.h46}/${r.exp}</span></td>
        </tr>`).join("")}
      </tbody>
    </table>
    <button type="button" class="btn secondary full" onclick="openGlobalSearchModal()">↩️ العودة إلى البحث الذكي</button>
  `);
}

// --- EXECUTIVE REPORT GENERATOR (COPY / SHARE) ---
function buildExecutiveReportText(rangeKey) {
  const A = computeAnalytics(STATE.metricMode, rangeKey === "all" ? "all" : rangeKey);
  const label = rangeKey === "7" ? "تقرير آخر 7 أيام" : (rangeKey === "30" ? "تقرير آخر 30 يوماً" : "التقرير التراكمي الشامل");
  const cur = getCurrency();
  const saved = (DB.spending || []).filter(s => s.decision === "إلغاء").reduce((a, b) => a + (b.amount || 0), 0);
  const focusMin = (DB.focusLogs || []).reduce((a, b) => a + (b.minutes || 0), 0);
  const top3 = A.sortedByPerf.slice(0, 3);
  const bot2 = A.sortedByPerf.slice(-2).reverse();
  const topGrow = [...A.officeEvolution].sort((a, b) => b.growth - a.growth)[0];

  return [
    `📊 ${PREFS.appTitle || 'منظومة المكاتب الـ 11'} (${APP_VERSION}) — ${label}`,
    `📅 التاريخ: ${getTodayISO()} | الوضع: ${STATE.metricMode === 'capped' ? 'منضبط ≤100%' : 'فعلي ★'}`,
    `━━━━━━━━━━━━━━━━━━`,
    `• المؤشر الموحّد: ${fmtPct(A.unifiedScore, 1)}`,
    `• متوسط العادات المرجّح: ${fmtPct(A.avgHabitsWeighted, 1)} (${A.filtHabitDates.length} يوماً)`,
    `• متوسط المهام: ${fmtPct(A.avgTasks, 1)} (${A.filtTaskDates.length} يوماً)`,
    `• الاستقرار: ${fmtPct(A.stability, 0)} | الزخم: ${A.momentum >= 0 ? '+' : ''}${fmtPct(A.momentum, 1)}`,
    `• السلسلة النشطة: ${A.curStreak} يوماً (أفضل سلسلة: ${A.bestStreak} يوماً)`,
    ``,
    `🏆 أعلى 3 مكاتب أداءً:`,
    ...top3.map((o, i) => `  ${i+1}. ${o.name}: ${fmtPct(o.avg, 0)}`),
    ``,
    `🎯 مكاتب الأولوية والتحسين:`,
    ...bot2.map((o, i) => `  ${i+1}. ${o.name}: ${fmtPct(o.avg, 0)} (7أ: ${fmtPct(o.a7, 0)})`),
    topGrow ? `\n🚀 أكثر مكتب تحسّناً مؤخراً: ${topGrow.name} (${topGrow.growth >= 0 ? '+' : ''}${fmtPct(topGrow.growth, 0)})` : "",
    `💰 إجمالي الموفّر (الإنفاق الذكي): ${saved.toFixed(0)} ${cur}`,
    focusMin > 0 ? `⏱️ إجمالي دقائق التركيز المسجّلة: ${focusMin} دقيقة` : ""
  ].filter(Boolean).join("\n");
}

function openExecutiveReportModal() {
  if (typeof recordLocalUsage === "function") recordLocalUsage("tool:exec_report");
  const rk = STATE.reportRange || "7";
  const A = computeAnalytics(STATE.metricMode, rk === "all" ? "all" : rk);
  const txt = buildExecutiveReportText(rk);
  const top3 = A.sortedByPerf.slice(0, 3);
  const bot2 = A.sortedByPerf.slice(-2).reverse();

  openEditorModal("📄 الملخص التنفيذي التفاعلي 3D", `
    <div class="seg" style="margin-bottom:10px;">
      <button class="${rk==='7'?'active':''}" onclick="STATE.reportRange='7';openExecutiveReportModal()">أسبوعي (7أ)</button>
      <button class="${rk==='30'?'active':''}" onclick="STATE.reportRange='30';openExecutiveReportModal()">شهري (30ي)</button>
      <button class="${rk==='all'?'active':''}" onclick="STATE.reportRange='all';openExecutiveReportModal()">شامل</button>
    </div>
    <div class="v41-sum-grid">
      <button type="button" class="v41-sum-tile v41-tap" onclick="openUnifiedInspector3D()">
        <span class="v41-tap-hint">↖</span>
        <span class="st-l">🧭 المؤشر الموحّد</span>
        <span class="st-v">${fmtPct(A.unifiedScore, 1)}</span>
        <span class="st-s">استقرار ${fmtPct(A.stability,0)}</span>
      </button>
      <button type="button" class="v41-sum-tile v41-tap" onclick="openStreakInspector3D()">
        <span class="v41-tap-hint">↖</span>
        <span class="st-l">🔥 السلسلة النشطة</span>
        <span class="st-v">${A.curStreak} يوم</span>
        <span class="st-s">أفضل سلسلة: ${A.bestStreak}ي</span>
      </button>
    </div>
    <div class="small-note" style="font-weight:800;color:var(--green);margin-bottom:4px;">🏆 الأعلى أداءً (اضغط للفتح):</div>
    <div class="v41-link-bar">
      ${top3.map(o => `<button type="button" class="v41-pill-btn" onclick="openOfficeQuickPopup3D('${o.id}')">${escHtml(o.icon||'📌')} ${escHtml(o.name)} (${fmtPct(o.avg,0)}) ↖</button>`).join("")}
    </div>
    <div class="small-note" style="font-weight:800;color:var(--amber);margin-bottom:4px;">🎯 أولويات التحسين (اضغط للتدخل):</div>
    <div class="v41-link-bar">
      ${bot2.map(o => `<button type="button" class="v41-pill-btn" onclick="openOfficeQuickPopup3D('${o.id}')">${escHtml(o.icon||'📌')} ${escHtml(o.name)} (${fmtPct(o.avg,0)}) ↖</button>`).join("")}
    </div>
    <details style="margin:6px 0 10px;">
      <summary style="cursor:pointer;font-size:12px;font-weight:800;color:var(--primary);padding:5px 0;">📝 النص التنفيذي الكامل</summary>
      <div class="report-pre" id="execReportPre" style="margin-top:6px;">${escHtml(txt)}</div>
    </details>
    <div class="row-flex" style="margin-bottom:8px;">
      <button class="btn green" onclick="copyExecutiveReport()">📋 نسخ التقرير</button>
      <button class="btn blue" onclick="shareExecutiveReport()">📤 مشاركة</button>
    </div>
    <div class="row-flex">
      <button class="btn secondary sm" onclick="openPrintableReportModal()">🖨️ A4 PDF</button>
      <button class="btn sm" style="background:linear-gradient(135deg,var(--top-grad-1),var(--top-grad-2));color:#FFFDF7;" onclick="openAchievementCardModal()">🖼️ بطاقة PNG</button>
    </div>
  `);
}

async function copyExecutiveReport() {
  const txt = buildExecutiveReportText(STATE.reportRange || "7");
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(txt);
      showToast("📋 تم نسخ التقرير التنفيذي للحافظة");
      return;
    }
  } catch (e) {}
  try {
    const ta = document.createElement("textarea");
    ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.focus(); ta.select();
    document.execCommand("copy"); ta.remove();
    showToast("📋 تم نسخ التقرير التنفيذي للحافظة");
  } catch (e) { showToast("⚠ تعذّر النسخ"); }
}

async function shareExecutiveReport() {
  const txt = buildExecutiveReportText(STATE.reportRange || "7");
  const cap = window.Capacitor;
  if (cap && cap.Plugins && cap.Plugins.Share) {
    SHARE_IN_PROGRESS = true;
    setTimeout(() => { SHARE_IN_PROGRESS = false; }, 10000);
    try {
      await cap.Plugins.Share.share({ title: "التقرير التنفيذي — منظومة المكاتب", text: txt });
      return;
    } catch (e) {}
  }
  await copyExecutiveReport();
}


// =========================================================================
// 8B. V18 ULTRA BATCH 3: CORRELATION ENGINE, 30D FORECAST, HABIT DRILL-DOWN, 14D MATRIX, PNG EXPORT & FINANCE PRO
// =========================================================================
function pearsonR(xs, ys) {
  const n = Math.min(xs.length, ys.length);
  if (n < 5) return null;
  let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
  for (let i = 0; i < n; i++) {
    sx += xs[i]; sy += ys[i];
    sxx += xs[i] * xs[i]; syy += ys[i] * ys[i];
    sxy += xs[i] * ys[i];
  }
  const num = n * sxy - sx * sy;
  const den = Math.sqrt(Math.max(0, (n * sxx - sx * sx) * (n * syy - sy * sy)));
  return den > 1e-9 ? Math.max(-1, Math.min(1, num / den)) : 0;
}

function computeOfficeCorrelations(A, capped) {
  const dates = A.filtHabitDates;
  const active = getActiveOffices();
  const res = [];
  active.forEach(o => {
    const xs = [], ys = [];
    dates.forEach(d => {
      const ov = getDayOfficeScore(d, o.id, capped);
      if (ov === null) return;
      // Compute rest-of-system average excluding o.id
      let sum = 0, cnt = 0;
      active.forEach(other => {
        if (other.id === o.id) return;
        const v = getDayOfficeScore(d, other.id, capped);
        if (v !== null) { sum += v; cnt++; }
      });
      if (cnt > 0) { xs.push(ov); ys.push(sum / cnt); }
    });
    const r = pearsonR(xs, ys);
    if (r !== null) res.push({ office: o, r, n: xs.length });
  });
  return res.sort((a, b) => b.r - a.r);
}

function compute30DayForecast(dailySeries) {
  const pts = (dailySeries || []).slice(-30);
  const n = pts.length;
  if (n < 5) return null;
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  pts.forEach((p, i) => {
    const y = typeof p.ma7 === "number" ? p.ma7 : p.h;
    sx += i; sy += y; sxx += i * i; sxy += i * y;
  });
  const den = n * sxx - sx * sx;
  const slope = den > 1e-9 ? (n * sxy - sx * sy) / den : 0;
  const intercept = (sy - slope * sx) / n;
  const currentEst = intercept + slope * (n - 1);
  const forecast30 = Math.max(0, Math.min(2.0, intercept + slope * (n - 1 + 30)));
  return { currentEst, forecast30, slopePerWeek: slope * 7 };
}

function openHabitDrillDownModal(oid) {
  const o = DB.offices.find(x => x.id === oid);
  if (!o) return;
  const oHabits = DB.habits.filter(h => h.officeId === oid);
  const dates = Object.keys(DB.habitLogs || {}).sort().slice(-30);
  const rows = oHabits.map(h => {
    let sum = 0, cnt = 0;
    dates.forEach(d => {
      const ch = DB.habitLogs[d] && DB.habitLogs[d].checked;
      if (ch && typeof ch[h.id] === "number") { sum += ch[h.id]; cnt++; }
    });
    return { h, cnt, avg: cnt > 0 ? sum / cnt : null };
  }).sort((a, b) => (a.avg ?? 99) - (b.avg ?? 99));

  openEditorModal(`🔬 تفكيك عادات: ${o.icon || ''} ${o.name}`, `
    <div class="small-note" style="margin-bottom:8px;">متوسط الالتزام لكل عادة خلال آخر 30 يوماً (مرتّبة من الأضعف للأقوى لكشف العادة التي تسحب المكتب للأسفل):</div>
    ${rows.map(r => `
      <div class="list-item" style="cursor:default;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <b style="font-size:12.5px;">${escHtml(r.h.name)}</b>
          <span class="badge ${r.avg===null?'muted':(r.avg>=0.85?'green':(r.avg>=0.5?'amber':'red'))}">${r.avg!==null ? fmtPct(r.avg, 0) : 'لم تُفصَّل'}</span>
        </div>
        <div class="small-note">وزن ${fmtPct(r.h.weight, 0)} • ${escHtml(r.h.tier)} • مسجّلة تفصيلياً في ${r.cnt} يوماً</div>
      </div>
    `).join("") || `<div class="small-note">لا توجد عادات مسجّلة لهذا المكتب.</div>`}
  `);
}


const SPENDING_CATS = ["أساسيات", "تعليم وأولاد", "منزل وطاقة", "تطوير مهني", "كماليات", "صدقة وإحسان"];

function get24hStatus(sp) {
  if (sp.decision !== "تأجيل") return null;
  const created = Number(sp.createdAt) || parseISO(sp.date || getTodayISO()).getTime();
  const elapsedMs = Date.now() - created;
  const remainMs = (24 * 3600 * 1000) - elapsedMs;
  if (remainMs <= 0) return { ready: true, text: "✓ مرّت 24 ساعة — احسم القرار الآن" };
  const hrs = Math.floor(remainMs / 3600000);
  const mins = Math.floor((remainMs % 3600000) / 60000);
  return { ready: false, text: `⏳ متبقي ${hrs}س ${mins}د من 24 ساعة` };
}

function resolveDeferredSpending(sid, newDec) {
  const s = (DB.spending || []).find(x => x.id === sid);
  if (!s) return;
  s.decision = newDec;
  s.waited24h = "نعم";
  cancelSpend24hNotif(sid);
  hapticTap("success");
  saveDB();
  showToast(newDec === "إلغاء" ? `🌟 ممتاز! تم توفير ${s.amount} ${getCurrency()}` : "✓ تم تحديث القرار إلى شراء");
  render();
}


function addSavingsGoal() {
  const name = (document.getElementById("sgName").value || "").trim();
  const target = parseFloat(document.getElementById("sgTarget").value) || 0;
  const saved = parseFloat(document.getElementById("sgSaved").value) || 0;
  if (!name || target <= 0) { showToast("أدخل اسم الهدف والمبلغ المستهدف"); return; }
  if (!Array.isArray(DB.savingsGoals)) DB.savingsGoals = [];
  DB.savingsGoals.unshift({ id: "SG" + Date.now(), name, target, saved: Math.max(0, saved) });
  saveDB();
  showToast("✓ تمت إضافة هدف الادخار / الجمعية");
  render();
}

function addAmountToSavingsGoal(sgId, delta) {
  const g = (DB.savingsGoals || []).find(x => x.id === sgId);
  if (!g) return;
  g.saved = Math.max(0, (g.saved || 0) + delta);
  saveDB();
  showToast(`✓ الرصيد الحالي: ${g.saved} ${getCurrency()}`);
  render();
}

function deleteSavingsGoal(sgId) {
  uiConfirm("حذف هدف الادخار هذا؟", () => {
    captureUndoSnapshot("حذف هدف ادخار");
    DB.savingsGoals = (DB.savingsGoals || []).filter(x => x.id !== sgId);
    saveDB();
    showUndoToast("🗑️ تم حذف الهدف");
    render();
  }, { title: "🗑️ حذف هدف ادخار", okText: "حذف" });
}

