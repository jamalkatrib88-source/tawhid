/* =========================================================================
   V49.0 ANALYTICS WEB WORKER (#14) — Off-Main-Thread Heavy Calculations
   Computes Pearson office correlations, 30-day linear trend forecast, and
   annual day-tier summaries without blocking 60fps UI frames.
   ========================================================================= */
self.onmessage = function(ev) {
  const msg = ev && ev.data;
  if (!msg || msg.type !== "COMPUTE_HEAVY") return;
  try {
    const offices = (msg.offices || []).filter(o => o.status === "نشط");
    const logs = msg.habitLogs || {};
    const capped = !!msg.capped;
    const target = Number(msg.target) || 0.85;

    const sumW = offices.reduce((s, o) => s + (Number(o.weight) || 0), 0) || 1;
    const wMap = {};
    offices.forEach(o => { wMap[o.id] = (Number(o.weight) || 0) / sumW; });

    const dates = Object.keys(logs).sort();
    const dailyPts = [];
    const annualTiers = {};

    for (const d of dates) {
      const sc = logs[d] && logs[d].scores;
      if (!sc) continue;
      let num = 0, den = 0;
      for (const o of offices) {
        const v = sc[o.id];
        if (typeof v === "number" && !Number.isNaN(v)) {
          num += (capped ? Math.min(1, v) : v) * (wMap[o.id] || 0);
          den += (wMap[o.id] || 0);
        }
      }
      if (den > 0) {
        const val = num / den;
        dailyPts.push({ d, val });
        const yr = d.slice(0, 4);
        if (!annualTiers[yr]) annualTiers[yr] = { elite: 0, good: 0, warn: 0, low: 0, total: 0 };
        annualTiers[yr].total++;
        if (val >= 1.0) annualTiers[yr].elite++;
        else if (val >= target) annualTiers[yr].good++;
        else if (val >= 0.70) annualTiers[yr].warn++;
        else annualTiers[yr].low++;
      }
    }

    // 30-day linear regression forecast
    const tail = dailyPts.slice(-30);
    let slope = 0, projected30 = tail.length ? tail[tail.length - 1].val : 0;
    if (tail.length >= 5) {
      const n = tail.length;
      let sx = 0, sy = 0, sxy = 0, sx2 = 0;
      for (let i = 0; i < n; i++) {
        sx += i; sy += tail[i].val; sxy += i * tail[i].val; sx2 += i * i;
      }
      const denom = n * sx2 - sx * sx;
      if (denom !== 0) {
        slope = (n * sxy - sx * sy) / denom;
        const intercept = (sy - slope * sx) / n;
        projected30 = Math.max(0, Math.min(1.6, intercept + slope * (n + 29)));
      }
    }

    // Top office correlations with overall daily score
    const corrs = [];
    for (const o of offices) {
      const xs = [], ys = [];
      for (const pt of dailyPts) {
        const v = logs[pt.d] && logs[pt.d].scores ? logs[pt.d].scores[o.id] : null;
        if (typeof v === "number" && !Number.isNaN(v)) {
          xs.push(capped ? Math.min(1, v) : v);
          ys.push(pt.val);
        }
      }
      if (xs.length >= 5) {
        const n = xs.length;
        const mx = xs.reduce((a, b) => a + b, 0) / n;
        const my = ys.reduce((a, b) => a + b, 0) / n;
        let num = 0, dx = 0, dy = 0;
        for (let i = 0; i < n; i++) {
          const ax = xs[i] - mx, ay = ys[i] - my;
          num += ax * ay; dx += ax * ax; dy += ay * ay;
        }
        const r = (dx > 0 && dy > 0) ? (num / Math.sqrt(dx * dy)) : 0;
        corrs.push({ officeId: o.id, name: o.name, r: Math.round(r * 1000) / 1000, samples: n });
      }
    }
    corrs.sort((a, b) => b.r - a.r);

    self.postMessage({
      type: "RESULT_HEAVY",
      rev: msg.rev,
      computedAt: Date.now(),
      totalDays: dailyPts.length,
      slope,
      projected30,
      topKeystone: corrs[0] || null,
      annualTiers
    });
  } catch (err) {
    self.postMessage({ type: "ERROR", message: String(err && err.message ? err.message : err) });
  }
};
