/**
 * src/modules/core-math.mjs — V48.0 Pure Deterministic Core Engine
 */

export function normalizeWeights(offices) {
  const active = (offices || []).filter(o => o.status === "نشط");
  const sum = active.reduce((s, o) => s + (Number(o.weight) || 0), 0) || 1;
  const map = {};
  (offices || []).forEach(o => {
    map[o.id] = o.status === "نشط" ? ((Number(o.weight) || 0) / sum) : 0;
  });
  return map;
}

export function calcDayWeightedScore(scores, offices, capped = false) {
  if (!scores || typeof scores !== "object") return null;
  const weights = normalizeWeights(offices);
  let num = 0, den = 0;
  for (const o of offices || []) {
    const v = scores[o.id];
    if (typeof v === "number" && !Number.isNaN(v)) {
      const val = capped ? Math.min(1, v) : v;
      const w = weights[o.id] || 0;
      if (w > 0) { num += val * w; den += w; }
    }
  }
  return den > 0 ? (num / den) : null;
}

export function calcStreakMetrics(habitLogs, offices, threshold = 0.8, capped = false) {
  const dates = Object.keys(habitLogs || {})
    .filter(d => calcDayWeightedScore(habitLogs[d]?.scores, offices, capped) !== null)
    .sort();
  let run = 0, bestStreak = 0;
  for (const d of dates) {
    const log = habitLogs[d];
    const v = calcDayWeightedScore(log?.scores, offices, capped);
    const isExempt = log?.scores && Object.values(log.scores).some(x => x === "exempt");
    if ((v !== null && v >= threshold) || isExempt) {
      run++;
      if (run > bestStreak) bestStreak = run;
    } else {
      run = 0;
    }
  }
  return { currentStreak: run, bestStreak, totalDays: dates.length };
}

export function sanitizeDatabaseIntegrity(db) {
  const fixes = [];
  if (!db || typeof db !== "object") return { fixes };
  if (db.habitLogs && typeof db.habitLogs === "object") {
    for (const [d, log] of Object.entries(db.habitLogs)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) {
        delete db.habitLogs[d];
        fixes.push("removed_invalid_date:" + d);
        continue;
      }
      if (log && log.scores && typeof log.scores === "object") {
        for (const [oid, val] of Object.entries(log.scores)) {
          if (typeof val === "number" && (Number.isNaN(val) || !Number.isFinite(val) || val < 0)) {
            delete log.scores[oid];
            fixes.push(`fixed_nan:${d}:${oid}`);
          }
        }
      }
    }
  }
  return { fixes };
}

export function mergeDeltaPayloads(localDB, remoteDB) {
  const out = structuredClone(localDB || {});
  const rem = remoteDB || {};
  const audit = [];

  const localRev = (localDB && localDB._revLog) || {};
  const remoteRev = (rem && rem._revLog) || {};
  const mergedRev = { ...localRev };

  out.habitLogs = out.habitLogs || {};
  for (const [date, rLog] of Object.entries(rem.habitLogs || {})) {
    const lLog = out.habitLogs[date];
    const key = `habitLogs:${date}`;
    const lTs = Number(localRev[key] || 0);
    const rTs = Number(remoteRev[key] || 0);
    if (!lLog) {
      out.habitLogs[date] = structuredClone(rLog);
      mergedRev[key] = Math.max(lTs, rTs, Date.now());
      audit.push({ key, action: "pull_new" });
    } else if (rTs > lTs) {
      out.habitLogs[date] = {
        ...lLog,
        ...structuredClone(rLog),
        scores: { ...(lLog.scores || {}), ...(rLog.scores || {}) },
        checked: { ...(lLog.checked || {}), ...(rLog.checked || {}) }
      };
      mergedRev[key] = rTs;
      audit.push({ key, action: "merge_remote_newer" });
    } else if (rTs === lTs) {
      out.habitLogs[date] = {
        ...rLog,
        ...lLog,
        scores: { ...(rLog.scores || {}), ...(lLog.scores || {}) },
        checked: { ...(rLog.checked || {}), ...(lLog.checked || {}) }
      };
    }
  }

  out.taskLogs = out.taskLogs || {};
  for (const [date, rTLog] of Object.entries(rem.taskLogs || {})) {
    const key = `taskLogs:${date}`;
    const lTs = Number(localRev[key] || 0);
    const rTs = Number(remoteRev[key] || 0);
    if (!out.taskLogs[date]) {
      out.taskLogs[date] = structuredClone(rTLog);
      mergedRev[key] = Math.max(lTs, rTs, Date.now());
      audit.push({ key, action: "pull_new" });
    } else if (rTs > lTs) {
      out.taskLogs[date] = structuredClone(rTLog);
      mergedRev[key] = rTs;
      audit.push({ key, action: "merge_remote_newer" });
    }
  }

  for (const arrField of ["spending", "focusLogs", "savingsGoals", "taskBacklog"]) {
    const lArr = Array.isArray(out[arrField]) ? out[arrField] : [];
    const rArr = Array.isArray(rem[arrField]) ? rem[arrField] : [];
    const byId = new Map();
    for (const item of lArr) if (item && item.id) byId.set(item.id, item);
    for (const rItem of rArr) {
      if (!rItem || !rItem.id) continue;
      const key = `${arrField}:${rItem.id}`;
      const existing = byId.get(rItem.id);
      if (!existing) {
        byId.set(rItem.id, structuredClone(rItem));
        mergedRev[key] = Number(remoteRev[key] || Date.now());
        audit.push({ key, action: "pull_new" });
      } else if (Number(remoteRev[key] || 0) > Number(localRev[key] || 0)) {
        byId.set(rItem.id, structuredClone(rItem));
        mergedRev[key] = Number(remoteRev[key]);
        audit.push({ key, action: "merge_remote_newer" });
      }
    }
    out[arrField] = Array.from(byId.values());
  }

  out._revLog = mergedRev;
  return { merged: out, changesApplied: audit.length, audit };
}

export function analyzePredictiveFriction(db, todayISO, target = 0.85, capped = false) {
  const offices = (db?.offices || []).filter(o => o.status === "نشط");
  const logs = db?.habitLogs || {};
  const dates = Object.keys(logs)
    .filter(d => calcDayWeightedScore(logs[d]?.scores, offices, capped) !== null)
    .sort();

  const triggers = [];
  for (const o of offices) {
    const afterDip = [], afterGood = [];
    for (let i = 0; i < dates.length - 1; i++) {
      const curScore = logs[dates[i]]?.scores?.[o.id];
      if (typeof curScore !== "number") continue;
      const nextOverall = calcDayWeightedScore(logs[dates[i + 1]]?.scores, offices, capped);
      if (nextOverall === null) continue;
      if (curScore < target) afterDip.push(nextOverall);
      else afterGood.push(nextOverall);
    }
    if (afterDip.length >= 2 && afterGood.length >= 2) {
      const avgDip = afterDip.reduce((a, b) => a + b, 0) / afterDip.length;
      const avgGood = afterGood.reduce((a, b) => a + b, 0) / afterGood.length;
      const drop = avgGood - avgDip;
      if (drop >= 0.04) {
        triggers.push({ officeId: o.id, officeName: o.name, icon: o.icon || "📌", dipSamples: afterDip.length, avgAfterGood: avgGood, avgAfterDip: avgDip, drop });
      }
    }
  }
  triggers.sort((a, b) => b.drop - a.drop);

  const arDays = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
  const dowBuckets = Array.from({ length: 7 }, () => []);
  for (const d of dates) {
    const [y, m, day] = d.split("-").map(Number);
    const dow = new Date(y, m - 1, day).getDay();
    const v = calcDayWeightedScore(logs[d]?.scores, offices, capped);
    if (v !== null) dowBuckets[dow].push(v);
  }
  const dowRanking = dowBuckets
    .map((arr, dow) => ({ dow, label: arDays[dow], count: arr.length, avg: arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null }))
    .filter(x => x.count >= 2)
    .sort((a, b) => a.avg - b.avg);

  const todayLog = logs[todayISO];
  const enteredToday = todayLog ? offices.filter(o => todayLog.scores && todayLog.scores[o.id] !== undefined).length : 0;
  const todayScore = todayLog ? calcDayWeightedScore(todayLog.scores, offices, capped) : null;
  const last3 = dates.slice(-3).map(d => calcDayWeightedScore(logs[d]?.scores, offices, capped));
  const avgLast3 = last3.length ? last3.reduce((a, b) => a + b, 0) / last3.length : 1;

  let riskScore = 15;
  if (enteredToday === 0) riskScore += 35;
  else if (enteredToday < Math.ceil(offices.length / 2)) riskScore += 18;
  if (todayScore !== null && todayScore < target) riskScore += 28;
  if (avgLast3 < target) riskScore += 20;
  riskScore = Math.max(0, Math.min(100, riskScore));

  return {
    sampleDays: dates.length,
    topTriggers: triggers.slice(0, 3),
    weakestDow: dowRanking[0] || null,
    riskScore,
    riskLevel: riskScore >= 65 ? "high" : (riskScore >= 35 ? "medium" : "low"),
    enteredToday,
    totalOffices: offices.length
  };
}

export function normalizeArabic(text) {
  return String(text || "")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseArabicVoiceCheckin(transcript, offices) {
  const norm = normalizeArabic(transcript);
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
    if (amount > 0) actions.push({ type: "spending", item: cleanItem, amount, decision });
  }

  const clauses = norm.split(/[،,.\n]|(?=\bو?(?:تعثرت|قصرت|فشلت|لم انجز|ما انجزت|نصف|نص|اتممت|انجزت|خلصت|ممتاز)\b)/g)
    .map(s => s.trim()).filter(Boolean);

  const seenOffices = new Set();
  for (const cl of clauses) {
    let val = 1.0, label = "تم 100%";
    if (/تعثرت|قصرت|فشلت|لم انجز|ما انجزت|صفر|0%/.test(cl)) { val = 0.0; label = "تعثر 0%"; }
    else if (/نصف|نص|جزئي|50%/.test(cl)) { val = 0.5; label = "جزئي 50%"; }
    else if (/فوق|مضاعف|125%|150%/.test(cl)) { val = 1.25; label = "متميز 125%"; }

    for (const o of offices || []) {
      const fullNorm = normalizeArabic(o.name);
      const shortNorm = fullNorm.replace(/^(?:مكتب|بيت|دائره)\s+/, "");
      if (shortNorm.length >= 3 && (cl.includes(fullNorm) || cl.includes(shortNorm))) {
        if (!seenOffices.has(o.id)) {
          seenOffices.add(o.id);
          actions.push({ type: "office_score", officeId: o.id, officeName: o.name, icon: o.icon || "📌", score: val, label });
        }
      }
    }
  }
  return actions;
}

export function evaluateFinance24h(spendingList, nowMs = Date.now(), ymPrefix = "") {
  const list = Array.isArray(spendingList) ? spendingList : [];
  const mature = [], waiting = [];
  let savedMonth = 0, savedYear = 0, savedTotal = 0;
  const yrPrefix = ymPrefix ? ymPrefix.slice(0, 4) : "";

  for (const s of list) {
    const amt = Number(s.amount) || 0;
    if (s.decision === "إلغاء") {
      savedTotal += amt;
      if (ymPrefix && String(s.date || "").startsWith(ymPrefix)) savedMonth += amt;
      if (yrPrefix && String(s.date || "").startsWith(yrPrefix)) savedYear += amt;
    } else if (s.decision === "تأجيل") {
      const created = Number(s.createdAt) || Date.parse((s.date || "2026-01-01") + "T00:00:00Z");
      const elapsed = nowMs - created;
      if (elapsed >= 24 * 3600 * 1000) mature.push(s);
      else waiting.push({ ...s, remainMs: (24 * 3600 * 1000) - elapsed });
    }
  }
  return { mature, waiting, savedMonth, savedYear, savedTotal };
}
