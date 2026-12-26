// =========================================================================
// 8. RENDER: TAB 4 — EXECUTIVE ANALYTICS PRO (12 TIME-EVOLUTION CHARTS)
// =========================================================================
function deltaBadgeHtml(diff, dec = 1) {
  if (diff === null || diff === undefined || isNaN(diff)) return `<span class="delta-pill flat">—</span>`;
  const pct = (diff * 100).toFixed(dec);
  if (diff > 0.005) return `<span class="delta-pill up">▲ +${pct}%</span>`;
  if (diff < -0.005) return `<span class="delta-pill down">▼ ${pct}%</span>`;
  return `<span class="delta-pill flat">• 0%</span>`;
}

function svgHorizontalBars(items, target = 0.85, maxVal = 1.6) {
  const rowH = 26, padL = 44, padR = 104, w = 360;
  const h = Math.max(40, items.length * rowH + 20);
  const barW = w - padL - padR;
  const mVal = Math.max(maxVal, ...items.map(i => Math.max(i.val || 0, i.marker || 0)), target + 0.1);
  const tx = padL + (target / mVal) * barW;

  let rows = "";
  items.forEach((it, idx) => {
    const y = idx * rowH + 6;
    const bw = Math.max(2, ((it.val || 0) / mVal) * barW);
    const fill = it.color || (it.val >= 1 ? "#15803D" : (it.val >= target ? "#D97706" : "#B91C1C"));
    const mx = typeof it.marker === "number" ? (padL + Math.min(1, it.marker / mVal) * barW) : null;
    rows += `
      <text x="${w - 4}" y="${y + 13}" text-anchor="end" font-size="10.2" font-weight="700" fill="currentColor">${escHtml(it.label)}</text>
      <rect x="${padL}" y="${y + 2}" width="${barW}" height="15" rx="4" fill="rgba(180,83,9,0.10)"/>
      <rect x="${padL}" y="${y + 2}" width="${bw.toFixed(1)}" height="15" rx="4" fill="${fill}"/>
      ${mx !== null ? `<circle cx="${mx.toFixed(1)}" cy="${y + 9.5}" r="4.2" fill="#1D4ED8" stroke="#FFFDF7" stroke-width="1.4"/>` : ""}
      <text x="${padL - 4}" y="${y + 13}" text-anchor="end" font-size="10" font-weight="800" fill="${fill}">${fmtPct(it.val, 0)}</text>
      <rect class="tap-pt" x="0" y="${y}" width="${w}" height="${rowH}" fill="transparent" onclick="showChartTip('${jsEscAttr(it.label)}','${jsEscAttr(fmtPct(it.val,1))}${typeof it.marker==='number' ? ' | آخر 7أ: '+jsEscAttr(fmtPct(it.marker,1)) : ''}')"/>
    `;
  });
  const targetLine = target ? `<line x1="${tx.toFixed(1)}" y1="2" x2="${tx.toFixed(1)}" y2="${h-12}" stroke="#B91C1C" stroke-width="1.3" stroke-dasharray="4,3"/>
    <text x="${tx.toFixed(1)}" y="${h-2}" text-anchor="middle" font-size="9" font-weight="700" fill="#B91C1C">هدف ${Math.round(target*100)}%</text>` : "";
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;direction:ltr;">${rows}${targetLine}</svg>`;
}

// CHART 1: Daily Evolution Area/Line + 7-Day Moving Average + Tasks MA7
function svgDailyTrendChart(series, target = 0.85, capped = false) {
  if (!series || series.length < 2) {
    return `<div class="small-note">سجّل يومين على الأقل لإظهار منحنى التطور اليومي.</div>`;
  }
  const w = 360, h = 185, padL = 34, padR = 14, padT = 16, padB = 28;
  const cw = w - padL - padR, ch = h - padT - padB;
  const allVals = series.flatMap(s => [s.h, s.ma7, s.tMa7].filter(v => typeof v === "number"));
  const minV = Math.max(0, Math.floor((Math.min(...allVals, target) - 0.08) * 10) / 10);
  const maxV = Math.max(capped ? 1.05 : 1.15, Math.ceil((Math.max(...allVals, target) + 0.06) * 10) / 10);
  const span = Math.max(0.2, maxV - minV);

  const xOf = i => padL + (i / Math.max(1, series.length - 1)) * cw;
  const yOf = v => padT + ch - ((v - minV) / span) * ch;

  // Horizontal grid lines (4 steps)
  let grid = "";
  for (let g = 0; g <= 3; g++) {
    const gv = minV + (span * g) / 3;
    const gy = yOf(gv);
    grid += `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${w - padR}" y2="${gy.toFixed(1)}" stroke="rgba(128,128,128,0.18)" stroke-width="1"/>
      <text x="${padL - 4}" y="${(gy + 3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="currentColor" opacity="0.65">${Math.round(gv * 100)}%</text>`;
  }

  // Raw daily polyline (light)
  const rawPts = series.map((s, i) => `${xOf(i).toFixed(1)},${yOf(s.h).toFixed(1)}`).join(" ");
  // 7-day Moving Average polyline + filled area
  const maPts = series.map((s, i) => `${xOf(i).toFixed(1)},${yOf(s.ma7).toFixed(1)}`).join(" ");
  const areaPath = `M ${xOf(0).toFixed(1)},${(padT + ch).toFixed(1)} L ` +
    series.map((s, i) => `${xOf(i).toFixed(1)},${yOf(s.ma7).toFixed(1)}`).join(" L ") +
    ` L ${xOf(series.length - 1).toFixed(1)},${(padT + ch).toFixed(1)} Z`;

  // Tasks MA7 polyline (if available)
  const taskPtsArr = [];
  series.forEach((s, i) => {
    if (typeof s.tMa7 === "number") taskPtsArr.push(`${xOf(i).toFixed(1)},${yOf(s.tMa7).toFixed(1)}`);
  });
  const taskLine = taskPtsArr.length >= 2
    ? `<polyline points="${taskPtsArr.join(" ")}" fill="none" stroke="#1D4ED8" stroke-width="1.8" stroke-dasharray="4,3" opacity="0.85"/>`
    : "";

  // Target dashed line
  const ty = yOf(target);
  const targetSvg = (target >= minV && target <= maxV)
    ? `<line x1="${padL}" y1="${ty.toFixed(1)}" x2="${w - padR}" y2="${ty.toFixed(1)}" stroke="#B91C1C" stroke-width="1.2" stroke-dasharray="4,3"/>`
    : "";

  // X-axis labels (5 evenly spaced dates)
  let xLabels = "";
  const ticks = Math.min(5, series.length);
  for (let t = 0; t < ticks; t++) {
    const idx = Math.round((t * (series.length - 1)) / Math.max(1, ticks - 1));
    xLabels += `<text x="${xOf(idx).toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="8.8" font-weight="700" fill="currentColor" opacity="0.78">${shortDate(series[idx].d)}</text>`;
  }

  const firstS = series[0], lastS = series[series.length - 1];
  let tapTargets = "";
  const hitStep = Math.max(1, Math.floor(series.length / 28));
  series.forEach((s, i) => {
    if (i % hitStep !== 0 && i !== series.length - 1) return;
    const tipTitle = `${getArDay(s.d)} ${s.d}`;
    const tipDet = `يومي: ${fmtPct(s.h, 1)} | متوسط 7أ: ${fmtPct(s.ma7, 1)}`;
    tapTargets += `<circle class="tap-pt" cx="${xOf(i).toFixed(1)}" cy="${yOf(s.ma7).toFixed(1)}" r="10" fill="transparent" onclick="showChartTip('${jsEscAttr(tipTitle)}','${jsEscAttr(tipDet)}')"/>`;
  });
  const dots = `
    <circle cx="${xOf(0).toFixed(1)}" cy="${yOf(firstS.ma7).toFixed(1)}" r="3.6" fill="#D97706" stroke="#FFFDF7" stroke-width="1.3"/>
    <circle cx="${xOf(series.length - 1).toFixed(1)}" cy="${yOf(lastS.ma7).toFixed(1)}" r="4.5" fill="#15803D" stroke="#FFFDF7" stroke-width="1.5"/>
    ${tapTargets}
  `;

  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;direction:ltr;">
    <defs>
      <linearGradient id="maGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#D97706" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="#D97706" stop-opacity="0.02"/>
      </linearGradient>
    </defs>
    ${grid}
    ${targetSvg}
    <path d="${areaPath}" fill="url(#maGrad)"/>
    <polyline points="${rawPts}" fill="none" stroke="#B45309" stroke-width="1" opacity="0.32"/>
    <polyline points="${maPts}" fill="none" stroke="#D97706" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    ${taskLine}
    ${dots}
    ${xLabels}
  </svg>
  <div class="chart-legend">
    <span><b style="color:#D97706;">━━</b> متوسط متحرك 7أ (الاتجاه)</span>
    <span><b style="color:#B45309;opacity:0.5;">━━</b> يومي خام</span>
    <span><b style="color:#1D4ED8;">---</b> اتجاه المهام</span>
    <span><b style="color:#B91C1C;">---</b> هدف ${Math.round(target * 100)}%</span>
  </div>`;
}

// CHART 2: Weekly Evolution Line Chart (Ending Fridays / Review Day)
function svgWeeklyTrendChart(weeks, target = 0.85, capped = false) {
  if (!weeks || weeks.length < 2) {
    return `<div class="small-note">سجّل أسبوعين على الأقل لعرض التطور الأسبوعي.</div>`;
  }
  const perW = 36;
  const padL = 34, padR = 16, padT = 22, padB = 30;
  const w = Math.max(360, padL + padR + (weeks.length - 1) * perW + 24);
  const h = 175;
  const cw = w - padL - padR, ch = h - padT - padB;
  const vals = weeks.flatMap(x => [x.hAvg, x.tAvg].filter(v => typeof v === "number"));
  const minV = Math.max(0, Math.floor((Math.min(...vals, target) - 0.1) * 10) / 10);
  const maxV = Math.max(capped ? 1.05 : 1.15, Math.ceil((Math.max(...vals, target) + 0.08) * 10) / 10);
  const span = Math.max(0.2, maxV - minV);

  const xOf = i => padL + 10 + (i / Math.max(1, weeks.length - 1)) * (cw - 20);
  const yOf = v => padT + ch - ((v - minV) / span) * ch;

  let grid = "";
  for (let g = 0; g <= 3; g++) {
    const gv = minV + (span * g) / 3;
    const gy = yOf(gv);
    grid += `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${w - padR}" y2="${gy.toFixed(1)}" stroke="rgba(128,128,128,0.18)" stroke-width="1"/>
      <text x="${padL - 4}" y="${(gy + 3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="currentColor" opacity="0.65">${Math.round(gv * 100)}%</text>`;
  }

  const hPts = [], tPts = [];
  let hDots = "", xLbls = "";
  weeks.forEach((wk, i) => {
    const x = xOf(i);
    if (typeof wk.hAvg === "number") {
      const y = yOf(wk.hAvg);
      hPts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      hDots += `<circle class="tap-pt" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10" fill="transparent" onclick="showChartTip('أسبوع حتى ${jsEscAttr(wk.we)}','عادات: ${jsEscAttr(fmtPct(wk.hAvg,1))}${typeof wk.tAvg==='number' ? ' | مهام: '+jsEscAttr(fmtPct(wk.tAvg,1)) : ''}')"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" fill="#B45309" stroke="#FFFDF7" stroke-width="1.2" pointer-events="none"/>`;
      if (weeks.length <= 14 || i % 2 === 0 || i === weeks.length - 1) {
        hDots += `<text x="${x.toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" font-size="8.2" font-weight="800" fill="#B45309">${Math.round(wk.hAvg * 100)}%</text>`;
      }
    }
    if (typeof wk.tAvg === "number") {
      tPts.push(`${x.toFixed(1)},${yOf(wk.tAvg).toFixed(1)}`);
    }
    if (weeks.length <= 10 || i % 2 === 0 || i === weeks.length - 1) {
      xLbls += `<text x="${x.toFixed(1)}" y="${h - 9}" text-anchor="middle" font-size="8.5" font-weight="700" fill="currentColor" opacity="0.8">${wk.label}</text>`;
    }
  });

  const ty = yOf(target);
  const area = hPts.length >= 2
    ? `<path d="M ${hPts[0].split(",")[0]},${(padT + ch).toFixed(1)} L ${hPts.join(" L ")} L ${hPts[hPts.length - 1].split(",")[0]},${(padT + ch).toFixed(1)} Z" fill="rgba(180,83,9,0.12)"/>`
    : "";

  return `<svg viewBox="0 0 ${w} ${h}" style="width:${w > 360 ? w + 'px' : '100%'};min-width:100%;height:auto;display:block;direction:ltr;">
    ${grid}
    <line x1="${padL}" y1="${ty.toFixed(1)}" x2="${w - padR}" y2="${ty.toFixed(1)}" stroke="#B91C1C" stroke-width="1.2" stroke-dasharray="4,3"/>
    ${area}
    ${hPts.length >= 2 ? `<polyline points="${hPts.join(" ")}" fill="none" stroke="#B45309" stroke-width="2.4" stroke-linejoin="round"/>` : ""}
    ${tPts.length >= 2 ? `<polyline points="${tPts.join(" ")}" fill="none" stroke="#15803D" stroke-width="2" stroke-dasharray="4,2" stroke-linejoin="round"/>` : ""}
    ${hDots}
    ${xLbls}
  </svg>
  <div class="chart-legend">
    <span><b style="color:#B45309;">●━</b> عادات الأسبوع</span>
    <span><b style="color:#15803D;">---</b> مهام الأسبوع</span>
    <span><b style="color:#B91C1C;">---</b> هدف ${Math.round(target * 100)}%</span>
  </div>`;
}

// CHART 3: Upgraded Monthly Combo Chart (Habits + Tasks Bars + Unified Trend Line)
function svgMonthlyChart(monthly) {
  if (!monthly.length) return `<div class="small-note">لا توجد بيانات شهرية لهذه السنة.</div>`;
  const perMonthW = 62;
  const padL = 34, padR = 14, padT = 22, padB = 28;
  const w = Math.max(360, padL + padR + monthly.length * perMonthW);
  const h = 170;
  const cw = w - padL - padR, ch = h - padT - padB;
  const target = DB.settings.officeTarget ?? 0.85;
  const maxV = Math.max(1.4, ...monthly.map(m => Math.max(m.hAvg || 0, m.tAvg || 0, m.uni || 0)));
  const groupW = cw / monthly.length;
  const bw = Math.min(20, groupW * 0.34);

  let bars = "", uniPts = [], uniDots = "";
  monthly.forEach((m, i) => {
    const cx = padL + i * groupW + groupW / 2;
    if (m.hAvg !== null) {
      const bh = (m.hAvg / maxV) * ch;
      const y = padT + ch - bh;
      bars += `<rect x="${(cx - bw - 1).toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="#B45309" opacity="0.88"/>
        <text x="${(cx - bw/2 - 1).toFixed(1)}" y="${(y - 3).toFixed(1)}" text-anchor="middle" font-size="8.6" font-weight="700" fill="#B45309">${Math.round(m.hAvg*100)}%</text>`;
    }
    if (m.tAvg !== null) {
      const bh = (m.tAvg / maxV) * ch;
      const y = padT + ch - bh;
      bars += `<rect x="${(cx + 1).toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="#15803D" opacity="0.88"/>
        <text x="${(cx + bw/2 + 1).toFixed(1)}" y="${(y - 3).toFixed(1)}" text-anchor="middle" font-size="8.6" font-weight="700" fill="#15803D">${Math.round(m.tAvg*100)}%</text>`;
    }
    if (m.uni !== null && m.uni !== undefined) {
      const uy = padT + ch - (m.uni / maxV) * ch;
      uniPts.push(`${cx.toFixed(1)},${uy.toFixed(1)}`);
      uniDots += `<circle cx="${cx.toFixed(1)}" cy="${uy.toFixed(1)}" r="3.6" fill="#1D4ED8" stroke="#FFFDF7" stroke-width="1.4"/>`;
    }
    bars += `<rect class="tap-pt" x="${(cx - groupW/2).toFixed(1)}" y="${padT}" width="${groupW.toFixed(1)}" height="${ch}" fill="transparent" onclick="showChartTip('${jsEscAttr(m.label)} (${m.days}ي)','عادات: ${jsEscAttr(fmtPct(m.hAvg,1))}${m.tAvg!==null?' | مهام: '+jsEscAttr(fmtPct(m.tAvg,1)):''}')"/><text x="${cx.toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="9.2" font-weight="700" fill="currentColor">${escHtml(m.label)}</text>`;
  });
  const ty = padT + ch - (target / maxV) * ch;
  return `<svg viewBox="0 0 ${w} ${h}" style="width:${w > 360 ? w + 'px' : '100%'};min-width:100%;height:auto;display:block;direction:ltr;">
    <line x1="${padL}" y1="${ty.toFixed(1)}" x2="${w-padR}" y2="${ty.toFixed(1)}" stroke="#B91C1C" stroke-width="1.2" stroke-dasharray="4,3"/>
    <text x="${padL-3}" y="${(ty+3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="#B91C1C">${Math.round(target*100)}%</text>
    ${bars}
    ${uniPts.length >= 2 ? `<polyline points="${uniPts.join(" ")}" fill="none" stroke="#1D4ED8" stroke-width="2.2" stroke-linejoin="round"/>` : ""}
    ${uniDots}
  </svg>
  <div class="chart-legend">
    <span><b style="color:#B45309;">■</b> العادات</span>
    <span><b style="color:#15803D;">■</b> المهام</span>
    <span><b style="color:#1D4ED8;">●━</b> المؤشر الموحد</span>
    <span><b style="color:#B91C1C;">---</b> هدف ${Math.round(target*100)}%</span>
  </div>`;
}

// CHART 4: Monthly Day-Quality 100% Stacked Evolution Chart
function svgMonthlyQualityTiers(monthly, target = 0.85) {
  const tPct = Math.round(target * 100);
  const valid = monthly.filter(m => m.tiers && m.tiers.total > 0);
  if (!valid.length) return `<div class="small-note">لا توجد بيانات كافية.</div>`;
  const rowH = 26, padL = 10, padR = 72, w = 360;
  const h = valid.length * rowH + 10;
  const barW = w - padL - padR;

  let rows = "";
  valid.forEach((m, i) => {
    const y = i * rowH + 4;
    const t = m.tiers;
    const segs = [
      { n: t.elite, col: "#15803D" },
      { n: t.good, col: "#34D399" },
      { n: t.warn, col: "#F59E0B" },
      { n: t.low, col: "#DC2626" }
    ];
    let curX = padL;
    let barSvg = "";
    segs.forEach(s => {
      if (!s.n) return;
      const sw = (s.n / t.total) * barW;
      const pct = Math.round((s.n / t.total) * 100);
      barSvg += `<rect x="${curX.toFixed(1)}" y="${y + 2}" width="${sw.toFixed(1)}" height="16" fill="${s.col}"/>`;
      if (sw >= 24) {
        barSvg += `<text x="${(curX + sw / 2).toFixed(1)}" y="${y + 13.5}" text-anchor="middle" font-size="8.8" font-weight="800" fill="#FFFDF7">${pct}%</text>`;
      }
      curX += sw;
    });
    const cid = "mqc_" + i;
    rows += `
      <defs><clipPath id="${cid}"><rect x="${padL}" y="${y + 2}" width="${barW}" height="16" rx="4"/></clipPath></defs>
      <text x="${w - 4}" y="${y + 14}" text-anchor="end" font-size="10" font-weight="700" fill="currentColor">${escHtml(m.label)} (${t.total})</text>
      <g clip-path="url(#${cid})">${barSvg}</g>
      <rect class="tap-pt" x="0" y="${y}" width="${w}" height="${rowH}" fill="transparent" onclick="showChartTip('${jsEscAttr(m.label)} (${t.total}ي)','متميز: ${t.elite} | هدف: ${t.good} | قريب: ${t.warn} | متعثر: ${t.low}')"/>
    `;
  });
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;direction:ltr;">${rows}</svg>
  <div class="chart-legend">
    <span><b style="color:#15803D;">■</b> متميز ≥100%</span>
    <span><b style="color:#34D399;">■</b> هدف ${tPct}–99%</span>
    <span><b style="color:#F59E0B;">■</b> قريب 70–${Math.max(70, tPct - 1)}%</span>
    <span><b style="color:#DC2626;">■</b> متعثر &lt;70%</span>
  </div>`;
}

// CHART 5: Interactive Office-by-Office Time Evolution Comparator
function svgOfficeCompareChart(A, oid1, oid2, gran, target, capped) {
  const o1 = DB.offices.find(o => o.id === oid1);
  const o2 = (oid2 && oid2 !== "NONE") ? DB.offices.find(o => o.id === oid2) : null;
  if (!o1) return `<div class="small-note">اختر مكتباً لعرض مساره.</div>`;

  let points = [];
  if (gran === "weekly") {
    points = A.weeklyAll.map(w => ({
      label: w.label,
      v1: typeof w.officeAvgs[o1.id] === "number" ? w.officeAvgs[o1.id] : null,
      v2: o2 && typeof w.officeAvgs[o2.id] === "number" ? w.officeAvgs[o2.id] : null
    })).filter(p => p.v1 !== null || p.v2 !== null);
  } else {
    points = A.filtHabitDates.map(d => ({
      label: shortDate(d),
      v1: getDayOfficeScore(d, o1.id, capped),
      v2: o2 ? getDayOfficeScore(d, o2.id, capped) : null
    })).filter(p => p.v1 !== null || p.v2 !== null);
  }

  if (points.length < 2) {
    return `<div class="small-note">لا توجد نقاط زمنية كافية لهذا المكتب في الفترة المحددة.</div>`;
  }

  const w = 360, h = 175, padL = 34, padR = 14, padT = 16, padB = 28;
  const cw = w - padL - padR, ch = h - padT - padB;
  const vals = points.flatMap(p => [p.v1, p.v2].filter(v => typeof v === "number"));
  const minV = Math.max(0, Math.floor((Math.min(...vals, target) - 0.1) * 10) / 10);
  const maxV = Math.max(capped ? 1.05 : 1.15, Math.ceil((Math.max(...vals, target) + 0.08) * 10) / 10);
  const span = Math.max(0.2, maxV - minV);

  const xOf = i => padL + (i / Math.max(1, points.length - 1)) * cw;
  const yOf = v => padT + ch - ((v - minV) / span) * ch;

  let grid = "";
  for (let g = 0; g <= 3; g++) {
    const gv = minV + (span * g) / 3;
    const gy = yOf(gv);
    grid += `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${w - padR}" y2="${gy.toFixed(1)}" stroke="rgba(128,128,128,0.18)" stroke-width="1"/>
      <text x="${padL - 4}" y="${(gy + 3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="currentColor" opacity="0.65">${Math.round(gv * 100)}%</text>`;
  }

  const pts1 = [], pts2 = [];
  let dots1 = "", dots2 = "";
  points.forEach((p, i) => {
    const x = xOf(i);
    if (typeof p.v1 === "number") {
      const y = yOf(p.v1);
      pts1.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      if (gran === "weekly" || points.length <= 20) {
        dots1 += `<circle class="tap-pt" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="transparent" onclick="showChartTip('${jsEscAttr(o1.name)} (${jsEscAttr(p.label)})','${jsEscAttr(fmtPct(p.v1,1))}${typeof p.v2==='number' && o2 ? ' | '+jsEscAttr(o2.name)+': '+jsEscAttr(fmtPct(p.v2,1)) : ''}')"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="#B45309" stroke="#FFFDF7" stroke-width="1.1" pointer-events="none"/>`;
      }
    }
    if (typeof p.v2 === "number") {
      const y = yOf(p.v2);
      pts2.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      if (gran === "weekly" || points.length <= 20) {
        dots2 += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="#1D4ED8" stroke="#FFFDF7" stroke-width="1.1"/>`;
      }
    }
  });

  let xLbls = "";
  const ticks = Math.min(5, points.length);
  for (let t = 0; t < ticks; t++) {
    const idx = Math.round((t * (points.length - 1)) / Math.max(1, ticks - 1));
    xLbls += `<text x="${xOf(idx).toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="8.8" font-weight="700" fill="currentColor" opacity="0.78">${points[idx].label}</text>`;
  }

  const ty = yOf(target);
  const area1 = pts1.length >= 2
    ? `<path d="M ${pts1[0].split(",")[0]},${(padT + ch).toFixed(1)} L ${pts1.join(" L ")} L ${pts1[pts1.length - 1].split(",")[0]},${(padT + ch).toFixed(1)} Z" fill="rgba(180,83,9,0.13)"/>`
    : "";

  const v1Nums = points.map(p => p.v1).filter(v => typeof v === "number");
  const startV = v1Nums[0], endV = v1Nums[v1Nums.length - 1];
  const diff1 = (typeof startV === "number" && typeof endV === "number") ? (endV - startV) : null;

  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;direction:ltr;">
    ${grid}
    ${(target >= minV && target <= maxV) ? `<line x1="${padL}" y1="${ty.toFixed(1)}" x2="${w - padR}" y2="${ty.toFixed(1)}" stroke="#B91C1C" stroke-width="1.2" stroke-dasharray="4,3"/>` : ""}
    ${area1}
    ${pts1.length >= 2 ? `<polyline points="${pts1.join(" ")}" fill="none" stroke="#B45309" stroke-width="2.5" stroke-linejoin="round"/>` : ""}
    ${pts2.length >= 2 ? `<polyline points="${pts2.join(" ")}" fill="none" stroke="#1D4ED8" stroke-width="2.2" stroke-dasharray="5,3" stroke-linejoin="round"/>` : ""}
    ${dots1}${dots2}
    ${xLbls}
  </svg>
  <div class="chart-legend">
    <span><b style="color:#B45309;">━━</b> ${escHtml(o1.icon || "")} ${escHtml(o1.name)}</span>
    ${o2 ? `<span><b style="color:#1D4ED8;">---</b> ${escHtml(o2.icon || "")} ${escHtml(o2.name)}</span>` : ""}
    <span><b style="color:#B91C1C;">---</b> هدف ${Math.round(target * 100)}%</span>
  </div>
  <div class="chart-summary-row">
    <div class="chart-mini-stat"><span class="cms-l">البداية</span><span class="cms-v">${fmtPct(startV, 0)}</span></div>
    <div class="chart-mini-stat"><span class="cms-l">الأحدث</span><span class="cms-v">${fmtPct(endV, 0)}</span></div>
    <div class="chart-mini-stat"><span class="cms-l">التغير الصافي</span><span class="cms-v">${deltaBadgeHtml(diff1, 0)}</span></div>
  </div>`;
}

// CHART 6: Momentum Diverging Bar Chart (Growth vs Decline)
function svgMomentumDiverging(officeEvolution) {
  const sorted = [...officeEvolution].sort((a, b) => b.growth - a.growth);
  if (!sorted.length) return `<div class="small-note">لا توجد مكاتب نشطة.</div>`;
  const rowH = 25, w = 360, padR = 104, padL = 36;
  const h = sorted.length * rowH + 22;
  const plotW = w - padL - padR;
  const centerX = padL + plotW / 2;
  const maxAbs = Math.max(0.15, ...sorted.map(o => Math.abs(o.growth || 0)));

  let rows = `<line x1="${centerX.toFixed(1)}" y1="4" x2="${centerX.toFixed(1)}" y2="${h - 14}" stroke="currentColor" stroke-width="1" opacity="0.35"/>`;
  sorted.forEach((o, idx) => {
    const y = idx * rowH + 6;
    const g = o.growth || 0;
    const bw = Math.max(2, (Math.abs(g) / maxAbs) * (plotW / 2 - 4));
    const isPos = g >= 0;
    const fill = isPos ? "#15803D" : "#DC2626";
    const bx = isPos ? centerX : (centerX - bw);
    const lblText = (isPos ? "+" : "") + Math.round(g * 100) + "%";
    rows += `
      <text x="${w - 4}" y="${y + 12.5}" text-anchor="end" font-size="10" font-weight="700" fill="currentColor">${escHtml((o.icon ? o.icon + " " : "") + o.name)}</text>
      <rect x="${bx.toFixed(1)}" y="${y + 2}" width="${bw.toFixed(1)}" height="14" rx="3.5" fill="${fill}"/>
      <text x="${padL - 4}" y="${y + 12.5}" text-anchor="end" font-size="9.5" font-weight="800" fill="${fill}">${lblText}</text>
      <rect class="tap-pt" x="0" y="${y}" width="${w}" height="${rowH}" fill="transparent" onclick="showChartTip('${jsEscAttr(o.name)}','آخر 14ي: ${jsEscAttr(fmtPct(o.avg14,0))} مقابل ${jsEscAttr(fmtPct(o.avgEarly,0))} (${jsEscAttr(lblText)})')"/>
    `;
  });
  rows += `<text x="${(centerX + plotW / 4).toFixed(1)}" y="${h - 2}" text-anchor="middle" font-size="8.8" font-weight="700" fill="#15803D">نمو ▲</text>
    <text x="${(centerX - plotW / 4).toFixed(1)}" y="${h - 2}" text-anchor="middle" font-size="8.8" font-weight="700" fill="#DC2626">▼ تراجع</text>`;
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;direction:ltr;">${rows}</svg>`;
}

// CHART 7: Mini SVG Sparkline Helper
function svgMiniSparkline(vals, target = 0.85) {
  if (!vals || vals.length < 2) return `<div class="small-note" style="height:30px;display:flex;align-items:center;">بيانات قليلة</div>`;
  const w = 136, h = 32, pad = 3;
  const minV = Math.min(...vals, target * 0.8);
  const maxV = Math.max(...vals, target * 1.05);
  const span = Math.max(0.15, maxV - minV);
  const pts = vals.map((v, i) => {
    const x = pad + (i / Math.max(1, vals.length - 1)) * (w - pad * 2);
    const y = pad + (h - pad * 2) - ((v - minV) / span) * (h - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const rising = vals[vals.length - 1] >= vals[0];
  const col = rising ? "#15803D" : "#DC2626";
  const lastPt = pts[pts.length - 1].split(",");
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:32px;display:block;direction:ltr;">
    <path d="M ${pts[0].split(",")[0]},${h - pad} L ${pts.join(" L ")} L ${lastPt[0]},${h - pad} Z" fill="${col}" opacity="0.14"/>
    <polyline points="${pts.join(" ")}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${lastPt[0]}" cy="${lastPt[1]}" r="2.8" fill="${col}"/>
  </svg>`;
}

// CHART 9: Evolution Radar / Spider Chart (Recent 30d vs Overall Baseline)
function svgAxesRadarChart(axesEvolution, capped = false) {
  if (!axesEvolution || axesEvolution.length < 3) {
    return `<div class="small-note">يتطلب مخطط الرادار 3 محاور نشطة على الأقل.</div>`;
  }
  const w = 340, h = 235, cx = 170, cy = 118, R = 76;
  const n = axesEvolution.length;
  const maxV = Math.max(capped ? 1.05 : 1.35, ...axesEvolution.flatMap(a => [a.avgAll, a.avg30]));

  const ptAt = (idx, ratio) => {
    const ang = -Math.PI / 2 + (idx * 2 * Math.PI) / n;
    return [cx + Math.cos(ang) * R * ratio, cy + Math.sin(ang) * R * ratio];
  };

  let web = "";
  [0.33, 0.66, 1.0].forEach(r => {
    const poly = axesEvolution.map((_, i) => ptAt(i, r).map(v => v.toFixed(1)).join(",")).join(" ");
    web += `<polygon points="${poly}" fill="none" stroke="rgba(128,128,128,0.25)" stroke-width="1"/>`;
  });

  let spokes = "", labels = "";
  axesEvolution.forEach((a, i) => {
    const [ex, ey] = ptAt(i, 1.0);
    spokes += `<line x1="${cx}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="rgba(128,128,128,0.25)" stroke-width="1"/>`;
    const [lx, ly] = ptAt(i, 1.24);
    const anchor = Math.abs(lx - cx) < 12 ? "middle" : (lx > cx ? "start" : "end");
    labels += `<text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="${anchor}" font-size="9.5" font-weight="800" fill="currentColor">${escHtml(a.axis)}</text>
      <text x="${lx.toFixed(1)}" y="${(ly + 14).toFixed(1)}" text-anchor="${anchor}" font-size="8.5" font-weight="700" fill="#15803D">${Math.round(a.avg30 * 100)}%</text>`;
  });

  const basePoly = axesEvolution.map((a, i) => ptAt(i, Math.min(1, a.avgAll / maxV)).map(v => v.toFixed(1)).join(",")).join(" ");
  const recPoly = axesEvolution.map((a, i) => ptAt(i, Math.min(1, a.avg30 / maxV)).map(v => v.toFixed(1)).join(",")).join(" ");

  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;max-width:340px;margin:0 auto;height:auto;display:block;direction:ltr;">
    ${web}${spokes}
    <polygon points="${basePoly}" fill="rgba(107,91,69,0.14)" stroke="#6B5B45" stroke-width="1.6" stroke-dasharray="4,3"/>
    <polygon points="${recPoly}" fill="rgba(21,128,61,0.24)" stroke="#15803D" stroke-width="2.4"/>
    ${axesEvolution.map((a, i) => {
      const [px, py] = ptAt(i, Math.min(1, a.avg30 / maxV));
      return `<circle class="tap-pt" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="12" fill="transparent" onclick="showChartTip('${jsEscAttr(a.axis)}','30ي: ${jsEscAttr(fmtPct(a.avg30,1))} | الكلي: ${jsEscAttr(fmtPct(a.avgAll,1))}')"/>
      <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.6" fill="#15803D" stroke="#FFFDF7" stroke-width="1.3" pointer-events="none"/>`;
    }).join("")}
    ${labels}
  </svg>
  <div class="chart-legend">
    <span><b style="color:#15803D;">■</b> آخر 30 يوماً</span>
    <span><b style="color:#6B5B45;">---</b> المتوسط التاريخي الكلي</span>
  </div>`;
}

// CHART 10: Day-of-Week Rhythm Chart (Saturday -> Friday)
function svgWeekdayRhythmChart(dowStats, target = 0.85) {
  const valid = dowStats.filter(d => d.hAvg !== null);
  if (!valid.length) return `<div class="small-note">لا توجد بيانات كافية لتحليل أيام الأسبوع.</div>`;
  const w = 360, h = 158, padL = 32, padR = 10, padT = 20, padB = 26;
  const cw = w - padL - padR, ch = h - padT - padB;
  const maxV = Math.max(1.25, ...dowStats.map(d => Math.max(d.hAvg || 0, d.tAvg || 0)));
  const colW = cw / 7;
  const bw = 14;

  let bars = "";
  dowStats.forEach((d, i) => {
    const cx = padL + i * colW + colW / 2;
    if (d.hAvg !== null) {
      const bh = (d.hAvg / maxV) * ch;
      const y = padT + ch - bh;
      const fill = d.hAvg >= 1 ? "#15803D" : (d.hAvg >= target ? "#D97706" : "#DC2626");
      bars += `<rect x="${(cx - bw - 1).toFixed(1)}" y="${y.toFixed(1)}" width="${bw}" height="${bh.toFixed(1)}" rx="3" fill="${fill}"/>
        <text x="${(cx - bw / 2 - 1).toFixed(1)}" y="${(y - 3).toFixed(1)}" text-anchor="middle" font-size="8.2" font-weight="800" fill="${fill}">${Math.round(d.hAvg * 100)}%</text>`;
    }
    if (d.tAvg !== null) {
      const bh = (d.tAvg / maxV) * ch;
      const y = padT + ch - bh;
      bars += `<rect x="${(cx + 1).toFixed(1)}" y="${y.toFixed(1)}" width="${bw}" height="${bh.toFixed(1)}" rx="3" fill="#1D4ED8" opacity="0.82"/>`;
    }
    bars += `<rect class="tap-pt" x="${(cx - colW / 2).toFixed(1)}" y="${padT}" width="${colW.toFixed(1)}" height="${ch + 20}" fill="transparent" onclick="showChartTip('يوم ${jsEscAttr(d.label)} (${d.count}ي)','عادات: ${jsEscAttr(fmtPct(d.hAvg,1))}${d.tAvg!==null?' | مهام: '+jsEscAttr(fmtPct(d.tAvg,1)):''}')"/>
    <text x="${cx.toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="9" font-weight="700" fill="currentColor" pointer-events="none">${d.label}</text>`;
  });
  const ty = padT + ch - (target / maxV) * ch;
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;direction:ltr;">
    <line x1="${padL}" y1="${ty.toFixed(1)}" x2="${w - padR}" y2="${ty.toFixed(1)}" stroke="#B91C1C" stroke-width="1.2" stroke-dasharray="4,3"/>
    <text x="${padL - 3}" y="${(ty + 3).toFixed(1)}" text-anchor="end" font-size="8.2" fill="#B91C1C">${Math.round(target * 100)}%</text>
    ${bars}
  </svg>
  <div class="chart-legend">
    <span><b style="color:#D97706;">■</b> العادات</span>
    <span><b style="color:#1D4ED8;">■</b> المهام</span>
    <span><b style="color:#B91C1C;">---</b> هدف ${Math.round(target * 100)}%</span>
  </div>`;
}

// CHART 11: Task Completion Trajectory Line Chart
function svgTaskTrendChart(taskSeries, target = 0.80) {
  if (!taskSeries || taskSeries.length < 2) {
    return `<div class="small-note">سجّل يومين على الأقل من المهام لعرض منحنى تطورها.</div>`;
  }
  const w = 360, h = 158, padL = 34, padR = 14, padT = 16, padB = 26;
  const cw = w - padL - padR, ch = h - padT - padB;
  const vals = taskSeries.flatMap(s => [s.v, s.ma7]);
  const minV = 0;
  const maxV = Math.max(1.15, Math.ceil((Math.max(...vals, target) + 0.06) * 10) / 10);
  const xOf = i => padL + (i / Math.max(1, taskSeries.length - 1)) * cw;
  const yOf = v => padT + ch - ((v - minV) / maxV) * ch;

  const rawPts = taskSeries.map((s, i) => `${xOf(i).toFixed(1)},${yOf(s.v).toFixed(1)}`).join(" ");
  const maPts = taskSeries.map((s, i) => `${xOf(i).toFixed(1)},${yOf(s.ma7).toFixed(1)}`).join(" ");
  const area = `M ${xOf(0).toFixed(1)},${(padT + ch).toFixed(1)} L ` + taskSeries.map((s, i) => `${xOf(i).toFixed(1)},${yOf(s.ma7).toFixed(1)}`).join(" L ") + ` L ${xOf(taskSeries.length - 1).toFixed(1)},${(padT + ch).toFixed(1)} Z`;

  let xLbls = "";
  const ticks = Math.min(5, taskSeries.length);
  for (let t = 0; t < ticks; t++) {
    const idx = Math.round((t * (taskSeries.length - 1)) / Math.max(1, ticks - 1));
    xLbls += `<text x="${xOf(idx).toFixed(1)}" y="${h - 7}" text-anchor="middle" font-size="8.6" font-weight="700" fill="currentColor" opacity="0.78">${shortDate(taskSeries[idx].d)}</text>`;
  }
  const ty = yOf(target);
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;direction:ltr;">
    <line x1="${padL}" y1="${ty.toFixed(1)}" x2="${w - padR}" y2="${ty.toFixed(1)}" stroke="#B91C1C" stroke-width="1.2" stroke-dasharray="4,3"/>
    <text x="${padL - 3}" y="${(ty + 3).toFixed(1)}" text-anchor="end" font-size="8.2" fill="#B91C1C">${Math.round(target * 100)}%</text>
    <path d="${area}" fill="rgba(29,78,216,0.12)"/>
    <polyline points="${rawPts}" fill="none" stroke="#1D4ED8" stroke-width="1" opacity="0.32"/>
    <polyline points="${maPts}" fill="none" stroke="#1D4ED8" stroke-width="2.5" stroke-linejoin="round"/>
    ${(() => {
      let tDots = "";
      const step = Math.max(1, Math.floor(taskSeries.length / 26));
      taskSeries.forEach((s, i) => {
        if (i % step !== 0 && i !== taskSeries.length - 1) return;
        tDots += `<circle class="tap-pt" cx="${xOf(i).toFixed(1)}" cy="${yOf(s.ma7).toFixed(1)}" r="10" fill="transparent" onclick="showChartTip('${jsEscAttr(getArDay(s.d)+' '+s.d)}','مهام اليوم: ${jsEscAttr(fmtPct(s.v,1))} | متوسط 7أ: ${jsEscAttr(fmtPct(s.ma7,1))}')"/>`;
      });
      return tDots;
    })()}
    ${xLbls}
  </svg>
  <div class="chart-legend">
    <span><b style="color:#1D4ED8;">━━</b> متوسط متحرك 7أ للمهام</span>
    <span><b style="color:#1D4ED8;opacity:0.4;">━━</b> إنجاز يومي</span>
  </div>`;
}

// CHART 13: Smart Spending Monthly & Cumulative Savings + Discipline Ring
function svgFinanceChart(fin, cur) {
  if (!fin || !fin.monthly || !fin.monthly.length) {
    return `<div class="small-note">سجّل بنوداً في «الإدارة ← 💰 الإنفاق» ليظهر منحنى التوفير التراكمي والانضباط المالي هنا.</div>`;
  }
  const months = fin.monthly;
  const perW = 64, padL = 38, padR = 16, padT = 20, padB = 26;
  const w = Math.max(360, padL + padR + months.length * perW);
  const h = 162, cw = w - padL - padR, ch = h - padT - padB;
  const maxBar = Math.max(10, ...months.map(m => Math.max(m.saved + m.deferred + m.spent, m.cumSaved)));
  const gW = cw / months.length;
  const bw = Math.min(26, gW * 0.44);

  let bars = "", cumPts = [], cumDots = "";
  months.forEach((m, i) => {
    const cx = padL + i * gW + gW / 2;
    let curY = padT + ch;
    [[m.saved, "#15803D"], [m.deferred, "#D97706"], [m.spent, "#DC2626"]].forEach(([val, col]) => {
      if (!val) return;
      const bh = (val / maxBar) * ch;
      curY -= bh;
      bars += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${curY.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${col}" opacity="0.88"/>`;
    });
    const cy = padT + ch - (m.cumSaved / maxBar) * ch;
    cumPts.push(`${cx.toFixed(1)},${cy.toFixed(1)}`);
    cumDots += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.6" fill="#1D4ED8" stroke="#FFFDF7" stroke-width="1.3"/>
      <text x="${cx.toFixed(1)}" y="${(cy - 6).toFixed(1)}" text-anchor="middle" font-size="8.2" font-weight="800" fill="#1D4ED8">${Math.round(m.cumSaved)}${escHtml(cur)}</text>`;
    bars += `<rect class="tap-pt" x="${(cx - gW / 2).toFixed(1)}" y="${padT}" width="${gW.toFixed(1)}" height="${ch + 18}" fill="transparent" onclick="showChartTip('${jsEscAttr(m.label)}','موفّر: ${m.saved.toFixed(0)}${jsEscAttr(cur)} | مؤجّل: ${m.deferred.toFixed(0)} | مصروف: ${m.spent.toFixed(0)} | تراكمي: ${m.cumSaved.toFixed(0)}')"/>
    <text x="${cx.toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="9" font-weight="700" fill="currentColor" pointer-events="none">${escHtml(m.label)}</text>`;
  });

  return `<svg viewBox="0 0 ${w} ${h}" style="width:${w > 360 ? w + 'px' : '100%'};min-width:100%;height:auto;display:block;direction:ltr;">
    <line x1="${padL}" y1="${padT + ch}" x2="${w - padR}" y2="${padT + ch}" stroke="rgba(128,128,128,0.3)" stroke-width="1"/>
    ${bars}
    ${cumPts.length >= 2 ? `<polyline points="${cumPts.join(" ")}" fill="none" stroke="#1D4ED8" stroke-width="2.2"/>` : ""}
    ${cumDots}
  </svg>
  <div class="chart-legend">
    <span><b style="color:#15803D;">■</b> موفَّر (إلغاء)</span>
    <span><b style="color:#D97706;">■</b> مؤجَّل</span>
    <span><b style="color:#DC2626;">■</b> مصروف</span>
    <span><b style="color:#1D4ED8;">●━</b> التوفير التراكمي</span>
  </div>`;
}

// CHART 14: Eisenhower 2x2 Quadrant Scatter (Office Strategic Weight vs Performance)
function svgPriorityQuadrant(officeStats, target = 0.85, capped = false) {
  const active = officeStats.filter(o => o.status === "نشط");
  if (!active.length) return `<div class="small-note">لا توجد مكاتب نشطة.</div>`;
  const w = 360, h = 215, padL = 36, padR = 16, padT = 18, padB = 30;
  const cw = w - padL - padR, ch = h - padT - padB;

  const minW = Math.max(0.02, Math.min(...active.map(o => o.normWeight)) - 0.015);
  const maxW = Math.max(0.14, Math.max(...active.map(o => o.normWeight)) + 0.015);
  const midW = (minW + maxW) / 2;

  const minP = Math.max(0, Math.min(...active.map(o => o.avg), target) - 0.08);
  const maxP = Math.max(capped ? 1.05 : 1.2, Math.max(...active.map(o => o.avg), target) + 0.08);

  const xOf = wt => padL + ((wt - minW) / Math.max(0.02, maxW - minW)) * cw;
  const yOf = pf => padT + ch - ((pf - minP) / Math.max(0.15, maxP - minP)) * ch;

  const mx = xOf(midW), my = yOf(target);

  // 4 Quadrant background tints
  const quads = `
    <rect x="${mx.toFixed(1)}" y="${padT}" width="${(padL + cw - mx).toFixed(1)}" height="${Math.max(0, my - padT).toFixed(1)}" fill="rgba(21,128,61,0.08)"/>
    <rect x="${mx.toFixed(1)}" y="${my.toFixed(1)}" width="${(padL + cw - mx).toFixed(1)}" height="${Math.max(0, padT + ch - my).toFixed(1)}" fill="rgba(220,38,38,0.09)"/>
    <rect x="${padL}" y="${padT}" width="${Math.max(0, mx - padL).toFixed(1)}" height="${Math.max(0, my - padT).toFixed(1)}" fill="rgba(29,78,216,0.05)"/>
    <rect x="${padL}" y="${my.toFixed(1)}" width="${Math.max(0, mx - padL).toFixed(1)}" height="${Math.max(0, padT + ch - my).toFixed(1)}" fill="rgba(245,158,11,0.06)"/>
    <line x1="${mx.toFixed(1)}" y1="${padT}" x2="${mx.toFixed(1)}" y2="${padT + ch}" stroke="rgba(128,128,128,0.35)" stroke-dasharray="3,3"/>
    <line x1="${padL}" y1="${my.toFixed(1)}" x2="${padL + cw}" y2="${my.toFixed(1)}" stroke="#B91C1C" stroke-width="1.2" stroke-dasharray="4,3"/>
    <text x="${padL + cw - 4}" y="${padT + 11}" text-anchor="end" font-size="8.2" font-weight="800" fill="#15803D">★ أبطال القمة</text>
    <text x="${padL + cw - 4}" y="${padT + ch - 5}" text-anchor="end" font-size="8.2" font-weight="800" fill="#DC2626">⚠ أولوية قصوى</text>
    <text x="${padL + 4}" y="${padT + 11}" text-anchor="start" font-size="8" font-weight="700" fill="#1D4ED8">مستقر</text>
    <text x="${padL + 4}" y="${padT + ch - 5}" text-anchor="start" font-size="8" font-weight="700" fill="#B45309">تحسين ثانوي</text>
  `;

  let dots = "";
  active.forEach((o, i) => {
    const cx = xOf(o.normWeight);
    const cy = yOf(o.avg);
    const col = o.avg >= 1.0 ? "#15803D" : (o.avg >= target ? "#D97706" : "#DC2626");
    const shortN = o.name.replace("مكتب ", "").replace("دائرة ", "").slice(0, 9);
    const dy = (i % 2 === 0) ? -9 : 13;
    dots += `<g class="tap-pt" onclick="showChartTip('${jsEscAttr(o.name)}','الأداء: ${jsEscAttr(fmtPct(o.avg,1))} | الوزن: ${jsEscAttr(fmtPct(o.normWeight,1))}');selectOfficeForChart('${o.id}')">
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="7.5" fill="${col}" stroke="#FFFDF7" stroke-width="1.8" opacity="0.92"/>
      <text x="${cx.toFixed(1)}" y="${(cy + dy).toFixed(1)}" text-anchor="middle" font-size="8.2" font-weight="800" fill="currentColor">${escHtml(shortN)}</text>
    </g>`;
  });

  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;direction:ltr;">
    <rect x="${padL}" y="${padT}" width="${cw}" height="${ch}" fill="none" stroke="rgba(128,128,128,0.28)"/>
    ${quads}
    <text x="${padL - 4}" y="${(my + 3).toFixed(1)}" text-anchor="end" font-size="8.2" font-weight="700" fill="#B91C1C">${Math.round(target * 100)}%</text>
    <text x="${padL - 4}" y="${padT + 6}" text-anchor="end" font-size="8" fill="currentColor" opacity="0.65">${Math.round(maxP * 100)}%</text>
    <text x="${padL - 4}" y="${padT + ch}" text-anchor="end" font-size="8" fill="currentColor" opacity="0.65">${Math.round(minP * 100)}%</text>
    <text x="${(padL + cw / 2).toFixed(1)}" y="${h - 7}" text-anchor="middle" font-size="8.8" font-weight="700" fill="currentColor" opacity="0.75">الأهمية الاستراتيجية (وزن المكتب % ←)</text>
    ${dots}
  </svg>`;
}

// CHART 15: Seasons Performance Comparison
function svgSeasonsChart(seasonsStats, target = 0.85) {
  if (!seasonsStats || !seasonsStats.length) return `<div class="small-note">لا توجد بيانات مواسم بعد.</div>`;
  return svgHorizontalBars(seasonsStats.map(s => ({
    label: `${s.season} (${s.days}ي)`,
    val: s.hAvg
  })), target, 1.35);
}

// CHART 16: Full-Year 12-Month Consistency Calendar Matrix (2026 / 2027+)
function renderAnnualConsistencyMatrix(yearStr, target, capped) {
  const yr = parseInt(yearStr, 10) || new Date().getFullYear();
  let loggedDays = 0, eliteDays = 0, goalDays = 0, bestYrStreak = 0, curRun = 0;
  let monthsHtml = "";

  for (let m = 0; m < 12; m++) {
    const daysInMo = new Date(yr, m + 1, 0).getDate();
    let moLogged = 0;
    let cells = "";
    for (let d = 1; d <= daysInMo; d++) {
      const ds = `${yr}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const v = getDayHabitsWeighted(ds, capped);
      let cls = "";
      if (v !== null) {
        loggedDays++; moLogged++;
        if (v >= 1.0) { cls = "c-elite"; eliteDays++; goalDays++; curRun++; }
        else if (v >= target) { cls = "c-good"; goalDays++; curRun++; }
        else if (v >= 0.70) { cls = "c-warn"; curRun = 0; }
        else { cls = "c-low"; curRun = 0; }
        if (curRun > bestYrStreak) bestYrStreak = curRun;
      } else {
        curRun = 0;
      }
      const hjCell = getHijriInfo(ds);
      const hjTip = hjCell ? ` (${hjCell.short})` : "";
      cells += `<button type="button" class="yr-cell ${cls}" title="${ds}${escHtml(hjTip)}: ${v!==null?Math.round(v*100)+'%':'—'}" onclick="setSelectedDate('${ds}');switchTab('habits')"></button>`;
    }
    monthsHtml += `<div class="yr-mo-box">
      <div class="yr-mo-title"><span>${AR_MONTHS[m]}</span><span style="opacity:0.65;">${moLogged}ي</span></div>
      <div class="yr-mo-cells">${cells}</div>
    </div>`;
  }

  return `
    <div class="chart-summary-row" style="margin-top:0;margin-bottom:9px;">
      <div class="chart-mini-stat"><span class="cms-l">أيام مسجلة (${yr})</span><span class="cms-v">${loggedDays}</span></div>
      <div class="chart-mini-stat"><span class="cms-l">أيام ≥100%</span><span class="cms-v" style="color:var(--green)">${eliteDays}</span></div>
      <div class="chart-mini-stat"><span class="cms-l">أطول سلسلة بالسنة</span><span class="cms-v">${bestYrStreak}ي</span></div>
    </div>
    <div class="yr-cal-grid">${monthsHtml}</div>
    <div class="chart-legend">
      <span><b style="color:#15803D;">■</b> ≥100%</span>
      <span><b style="color:#34D399;">■</b> ${Math.round(target*100)}–99%</span>
      <span><b style="color:#F59E0B;">■</b> 70–84%</span>
      <span><b style="color:#DC2626;">■</b> &lt;70%</span>
    </div>
  `;
}

// CHART 17: Statistical Distribution Histogram (Daily Scores)
function svgDistributionHistogram(buckets, avgV, medV) {
  const total = buckets.reduce((s, b) => s + b.count, 0);
  if (!total) return `<div class="small-note">لا توجد أيام مسجلة في هذه الفترة.</div>`;
  const w = 360, h = 152, padL = 16, padR = 16, padT = 22, padB = 26;
  const cw = w - padL - padR, ch = h - padT - padB;
  const maxC = Math.max(1, ...buckets.map(b => b.count));
  const colW = cw / buckets.length;
  const bw = Math.min(44, colW * 0.68);

  let bars = "";
  buckets.forEach((b, i) => {
    const cx = padL + i * colW + colW / 2;
    const bh = (b.count / maxC) * ch;
    const y = padT + ch - bh;
    const pct = Math.round((b.count / total) * 100);
    bars += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(2, bh).toFixed(1)}" rx="5" fill="${b.col}" opacity="0.9"/>
      <text x="${cx.toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" font-size="8.6" font-weight="800" fill="${b.col}">${b.count}ي (${pct}%)</text>
      <text x="${cx.toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="9" font-weight="700" fill="currentColor">${b.label}</text>
      <rect class="tap-pt" x="${(cx - colW / 2).toFixed(1)}" y="${padT}" width="${colW.toFixed(1)}" height="${ch + 20}" fill="transparent" onclick="showChartTip('نطاق ${jsEscAttr(b.label)}','${b.count} يوماً (${pct}% من الإجمالي)')"/>`;
  });
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;direction:ltr;">
    <line x1="${padL}" y1="${padT + ch}" x2="${w - padR}" y2="${padT + ch}" stroke="rgba(128,128,128,0.3)"/>
    ${bars}
  </svg>
  <div class="chart-summary-row">
    <div class="chart-mini-stat"><span class="cms-l">المتوسط الحسابي</span><span class="cms-v">${fmtPct(avgV, 1)}</span></div>
    <div class="chart-mini-stat"><span class="cms-l">الوسيط (Median)</span><span class="cms-v">${fmtPct(medV, 1)}</span></div>
    <div class="chart-mini-stat"><span class="cms-l">إجمالي الأيام</span><span class="cms-v">${total} يوماً</span></div>
  </div>`;
}

function selectOfficeForChart(oid) {
  STATE.chartOffice1 = oid;
  STATE.dashSubTab = "offices";
  render();
}


function render14DayOfficeMatrix(A, target, capped) {
  const dates = A.allHabitDates.slice(-14);
  const active = getActiveOffices();
  if (!dates.length || !active.length) return `<div class="small-note">لا توجد بيانات كافية لخريطة الـ 14 يوماً.</div>`;
  const thead = `<tr><th>المكتب</th>${dates.map(d => `<th>${d.slice(8)}</th>`).join("")}</tr>`;
  const tbody = active.map(o => {
    const cells = dates.map(d => {
      const raw = DB.habitLogs[d] && DB.habitLogs[d].scores ? DB.habitLogs[d].scores[o.id] : undefined;
      let cls = "";
      if (raw === "exempt") cls = "c-ex";
      else if (typeof raw === "number") {
        const v = capped ? Math.min(1, raw) : raw;
        if (v >= 1.0) cls = "c-hi";
        else if (v >= target) cls = "c-ok";
        else if (v >= 0.70) cls = "c-mid";
        else cls = "c-lo";
      }
      return `<td><span class="mat14-dot ${cls}" title="${d}: ${typeof raw==='number'?Math.round(raw*100)+'%':(raw==='exempt'?'معفى':'—')}" onclick="setSelectedDate('${d}');STATE.openOfficeId='${o.id}';switchTab('habits')"></span></td>`;
    }).join("");
    const shortN = (o.icon ? o.icon + " " : "") + o.name.replace("مكتب ", "").replace("دائرة ", "").slice(0, 10);
    return `<tr><td onclick="openHabitDrillDownModal('${o.id}')" style="cursor:pointer;">${escHtml(shortN)}</td>${cells}</tr>`;
  }).join("");
  return `<div class="mat14-wrap"><table class="mat14-tbl"><thead>${thead}</thead><tbody>${tbody}</tbody></table></div>
    <div class="small-note" style="margin-top:5px;">انقر على اسم أي مكتب لتفكيك عاداته، أو على أي مربع لفتح ذلك اليوم.</div>`;
}

async function exportSvgCardAsPng(cardId, filenameBase) {
  const card = document.getElementById(cardId);
  if (!card) { showToast("لم يُعثر على الرسم البياني"); return; }
  const svg = card.querySelector("svg");
  if (!svg) { showToast("لا يوجد رسم SVG داخل هذه البطاقة"); return; }
  try {
    const clone = svg.cloneNode(true);
    const vb = (clone.getAttribute("viewBox") || "0 0 360 180").split(/\s+/).map(Number);
    const sw = vb[2] || 360, sh = vb[3] || 180;
    const scale = 3;
    clone.setAttribute("width", sw * scale);
    clone.setAttribute("height", sh * scale);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const svgStr = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = sw * scale;
      canvas.height = sh * scale;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = PREFS.theme === "dark" ? "#1F1B17" : "#FFFDF7";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      const a = document.createElement("a");
      a.download = `${filenameBase || 'chart'}_${getTodayISO()}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
      showToast("📷 تم حفظ الرسم البياني كصورة PNG");
    };
    img.onerror = () => { URL.revokeObjectURL(url); showToast("⚠ تعذّر تحويل الرسم لصورة"); };
    img.src = url;
  } catch (e) {
    showToast("⚠ تعذّر حفظ الصورة");
  }
}

// --- FINANCE PRO HELPERS (24h Countdown, Categories, FX, Cap, Savings Goals) ---

function renderDashboard() {
  const A = computeAnalytics(STATE.metricMode, STATE.periodFilter);
  const capped = STATE.metricMode === "capped";
  const target = DB.settings.officeTarget ?? 0.85;
  const hwPct = Math.round((DB.settings.habitsWeight ?? 0.7) * 100);
  const twPct = Math.round((DB.settings.tasksWeight ?? 0.3) * 100);
  const sub = STATE.dashSubTab || "timeline";
  const showAll = (sub === "all");

  if (!STATE.chartOffice1 || !DB.offices.some(o => o.id === STATE.chartOffice1)) {
    const defO = A.sortedByPriority[0] || DB.offices[0];
    STATE.chartOffice1 = defO ? defO.id : "";
  }

  const weak1 = A.sortedByPerf[A.sortedByPerf.length - 1];
  const weak2 = A.sortedByPerf[A.sortedByPerf.length - 2];
  const deltaH = ((STATE.simWeak1 / 100) * (weak1 ? weak1.normWeight : 0)) + ((STATE.simWeak2 / 100) * (weak2 ? weak2.normWeight : 0));
  const simHabits = A.avgHabitsWeighted + deltaH;
  const simUnified = ((DB.settings.habitsWeight ?? 0.7) * simHabits) + ((DB.settings.tasksWeight ?? 0.3) * A.avgTasks);

  const hmDates = [];
  const hmEnd = A.refEnd || getTodayISO();
  for (let i = 34; i >= 0; i--) hmDates.push(addDaysISO(hmEnd, -i));

  const monthlyFiltered = STATE.chartYearFilter === "ALL"
    ? A.monthlyAll
    : A.monthlyAll.filter(m => m.yr === STATE.chartYearFilter);
  const weeklyFiltered = STATE.chartYearFilter === "ALL"
    ? A.weeklyAll
    : A.weeklyAll.filter(w => w.yr === STATE.chartYearFilter);

  // Daily trajectory stats
  const dsArr = A.dailySeries;
  const firstMA = dsArr.length ? dsArr[0].ma7 : null;
  const lastMA = dsArr.length ? dsArr[dsArr.length - 1].ma7 : null;
  const trajDiff = (firstMA !== null && lastMA !== null) ? (lastMA - firstMA) : null;
  const maxDay = dsArr.length ? dsArr.reduce((b, x) => x.h > b.h ? x : b, dsArr[0]) : null;
  const minDay = dsArr.length ? dsArr.reduce((b, x) => x.h < b.h ? x : b, dsArr[0]) : null;

  // Weekly delta
  const wkLen = weeklyFiltered.length;
  const wkDiff = (wkLen >= 2 && weeklyFiltered[wkLen - 1].hAvg !== null && weeklyFiltered[wkLen - 2].hAvg !== null)
    ? (weeklyFiltered[wkLen - 1].hAvg - weeklyFiltered[wkLen - 2].hAvg) : null;

  // Best & worst weekday
  const validDows = A.dowStats.filter(d => d.hAvg !== null);
  const bestDow = validDows.length ? [...validDows].sort((a, b) => b.hAvg - a.hAvg)[0] : null;
  const worstDow = validDows.length ? [...validDows].sort((a, b) => a.hAvg - b.hAvg)[0] : null;

  // Header + Global Filters + Executive KPIs
  let html = `<div class="card">
    <div class="card-head">
      <h3 class="card-title">📊 لوحة القيادة التنفيذية</h3>
      <div style="display:flex;gap:5px;flex-wrap:wrap;">
        <button class="btn xs blue" onclick="openPrintableReportModal()">🖨️ تقرير A4 PDF</button>
        <button class="btn xs green" onclick="openExecutiveReportModal()">📄 ملخص نصي</button>
        <button class="btn xs secondary" onclick="openAchievementCardModal()">🖼️ PNG</button>
      </div>
    </div>
    <div class="row-flex" style="margin-bottom:8px;">
      <div class="seg">
        <button class="${STATE.metricMode==='actual'?'active':''}" onclick="STATE.metricMode='actual';render()">فعلي (مع المكافأة)</button>
        <button class="${STATE.metricMode==='capped'?'active':''}" onclick="STATE.metricMode='capped';render()">منضبط (≤100%)</button>
      </div>
    </div>
    <div class="seg" style="margin-bottom:10px;">
      ${[["all","الكل"],["90","90ي"],["30","30ي"],["14","14ي"],["7","7أ"]].map(([k,l]) => `
        <button class="${STATE.periodFilter===k?'active':''}" onclick="STATE.periodFilter='${k}';render()">${l}</button>
      `).join("")}
    </div>
    <div class="kpi-grid">
      <div class="kpi-box v41-tap" onclick="openUnifiedInspector3D()" title="تفاصيل معادلة المؤشر الموحد">
        <span class="v41-tap-hint">↖</span>
        <span class="kpi-lbl">المؤشر الموحد (${hwPct}/${twPct})</span>
        <span class="kpi-val">${fmtPct(A.unifiedScore, 1)}</span>
        <span class="kpi-sub">${A.periodCompare.hasPrev ? 'تطور 30ي: ' + deltaBadgeHtml(A.periodCompare.cur30Uni - A.periodCompare.prv30Uni, 1) : 'يعتمد أوزان المكاتب'}</span>
      </div>
      <div class="kpi-box v41-tap" onclick="selectDashSubTab('offices')" title="عرض تطور المكاتب الـ 11">
        <span class="v41-tap-hint">↖</span>
        <span class="kpi-lbl">متوسط العادات المرجّح</span>
        <span class="kpi-val">${fmtPct(A.avgHabitsWeighted, 1)}</span>
        <span class="kpi-sub">المسار: ${deltaBadgeHtml(trajDiff, 1)} (${A.filtHabitDates.length}ي)</span>
      </div>
      <div class="kpi-box v41-tap" onclick="switchTab('tasks')" title="فتح صفحة المهام اليومية">
        <span class="v41-tap-hint">↖</span>
        <span class="kpi-lbl">متوسط المهام (${A.filtTaskDates.length}ي)</span>
        <span class="kpi-val">${fmtPct(A.avgTasks, 1)}</span>
        <span class="kpi-sub">فجوة التوازن: ${fmtPct(A.balanceGap, 1)}</span>
      </div>
      <div class="kpi-box v41-tap" onclick="openStreakInspector3D()" title="تفاصيل السلسلة والاستقرار">
        <span class="v41-tap-hint">↖</span>
        <span class="kpi-lbl">الاستقرار والزخم</span>
        <span class="kpi-val">${fmtPct(A.stability, 0)}</span>
        <span class="kpi-sub">زخم: ${deltaBadgeHtml(A.momentum, 1)} • 🔥 ${A.curStreak}ي</span>
      </div>
    </div>
  </div>`;

  // Sub-Navigation Tabs for Clean Single-Column Mobile Reading (respects 30-day usage pruning!)
  const hiddenDash = Array.isArray(PREFS.hiddenDashTabs) ? PREFS.hiddenDashTabs : [];
  const dashTabsAll = [
    ["timeline", "📈 المسار الزمني"],
    ["cause", "🧠 السبب والنتيجة"],
    ["offices", "🏛️ تطور المكاتب"],
    ["balance", "⚖️ التوازن والسنة"],
    ["finance", "💰 المال والتركيز"],
    ["tasks", "🎯 المهام والمحاكي"],
    ["all", "📋 عرض الكل"]
  ];
  const dashTabs = dashTabsAll.filter(([k]) => k === "all" || k === sub || !hiddenDash.includes(k));
  html += `<div class="card" style="padding:8px;">
    <div class="chips">
      ${dashTabs.map(([k, l]) => `<button class="chip ${sub===k?'active':''}" onclick="selectDashSubTab('${k}')">${l}</button>`).join("")}
    </div>
    ${hiddenDash.length ? `<div class="small-note" style="margin-top:6px;">تم إخفاء ${hiddenDash.length} تبويب(ات) عبر تقليم الزوائد — <a href="javascript:void(0)" onclick="openUsageAuditModal()" style="color:var(--accent);font-weight:800;">إدارة الظهور</a></div>` : ""}
  </div>`;

  // =========================================================================
  // SECTION A: TIME EVOLUTION (المسار الزمني)
  // =========================================================================
  if (sub === "timeline" || showAll) {
    const fc30 = compute30DayForecast(A.dailySeries);
    html += `<div class="card" id="chartCardDaily">
      <div class="card-head">
        <h3 class="card-title">📈 التطور اليومي والمتوسط المتحرك (7 أيام)</h3>
        <div style="display:flex;gap:5px;align-items:center;">
          ${deltaBadgeHtml(trajDiff, 1)}
          <button class="btn xs secondary" onclick="exportSvgCardAsPng('chartCardDaily','daily_trend')">📷 PNG</button>
        </div>
      </div>
      ${fc30 ? `<div class="small-note" style="margin-bottom:5px;color:var(--blue);font-weight:700;">🔮 توقّع المسار بعد 30 يوماً (حسب وتيرتك الحالية): <b>${fmtPct(fc30.forecast30, 1)}</b> (${fc30.slopePerWeek >= 0 ? '+' : ''}${fmtPct(fc30.slopePerWeek, 1)}/أسبوع)</div>` : ""}
      <div class="small-note" style="margin-bottom:6px;">الخط الذهبي العريض يزيل تذبذب اليوم الواحد ويكشف اتجاه صعودك أو هبوطك الحقيقي عبر الزمن.</div>
      <div class="svg-wrap">${svgDailyTrendChart(A.dailySeries, target, capped)}</div>
      <div class="chart-summary-row">
        <div class="chart-mini-stat"><span class="cms-l">بداية ← نهاية</span><span class="cms-v">${fmtPct(firstMA, 0)} ← ${fmtPct(lastMA, 0)}</span></div>
        <div class="chart-mini-stat"><span class="cms-l">أعلى يوم</span><span class="cms-v" style="color:var(--green)">${maxDay ? fmtPct(maxDay.h, 0) + ' (' + shortDate(maxDay.d) + ')' : '—'}</span></div>
        <div class="chart-mini-stat"><span class="cms-l">أدنى يوم</span><span class="cms-v" style="color:var(--red)">${minDay ? fmtPct(minDay.h, 0) + ' (' + shortDate(minDay.d) + ')' : '—'}</span></div>
      </div>
    </div>`;

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">📆 التطور الأسبوعي (نهاية كل ${AR_DAYS[getReviewDay()]})</h3>
        ${deltaBadgeHtml(wkDiff, 1)}
      </div>
      <div class="small-note" style="margin-bottom:6px;">${weeklyFiltered.length} أسبوعاً متتالياً (اسحب أفقياً لاستعراض كامل الأسابيع).</div>
      <div class="svg-wrap">${svgWeeklyTrendChart(weeklyFiltered, target, capped)}</div>
    </div>`;

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🗓️ المسار الشهري والمؤشر الموحّد</h3>
        <select style="width:105px;padding:4px 6px;font-size:11.5px;" onchange="STATE.chartYearFilter=this.value;render()">
          <option value="ALL" ${STATE.chartYearFilter==='ALL'?'selected':''}>كل السنوات</option>
          ${A.availableYears.map(y => `<option value="${y}" ${STATE.chartYearFilter===y?'selected':''}>سنة ${y}</option>`).join("")}
        </select>
      </div>
      <div class="svg-wrap">${svgMonthlyChart(monthlyFiltered)}</div>
    </div>`;

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🧱 جودة الأيام شهرياً (نسبة التماسك)</h3>
        <span class="badge muted">${monthlyFiltered.length} أشهر</span>
      </div>
      <div class="small-note" style="margin-bottom:6px;">يكشف كيف تحوّلت أيامك من التذبذب إلى الامتياز (≥100%) عبر الأشهر.</div>
      <div class="svg-wrap">${svgMonthlyQualityTiers(monthlyFiltered, target)}</div>
    </div>`;
  }

  // =========================================================================
  // SECTION B: OFFICE EVOLUTION (تطور المكاتب)
  // =========================================================================
  if (sub === "offices" || showAll) {
    html += `<div class="card" style="border-right:4px solid var(--accent);">
      <div class="card-head">
        <h3 class="card-title">🔍 مقارنة تطور المكاتب عبر الزمن</h3>
        <div class="seg" style="width:128px;">
          <button class="${STATE.officeChartGran==='weekly'?'active':''}" onclick="STATE.officeChartGran='weekly';render()">أسبوعي</button>
          <button class="${STATE.officeChartGran==='daily'?'active':''}" onclick="STATE.officeChartGran='daily';render()">يومي</button>
        </div>
      </div>
      <div class="row-flex" style="margin-bottom:8px;">
        <div>
          <label class="flbl">المكتب الرئيسي</label>
          <select onchange="STATE.chartOffice1=this.value;render()">
            ${DB.offices.map(o => `<option value="${o.id}" ${STATE.chartOffice1===o.id?'selected':''}>${escHtml((o.icon||'')+' '+o.name)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="flbl">مقارنة مع مكتب ثانٍ</label>
          <select onchange="STATE.chartOffice2=this.value;render()">
            <option value="NONE" ${STATE.chartOffice2==='NONE'?'selected':''}>— بدون مقارنة —</option>
            ${DB.offices.filter(o => o.id !== STATE.chartOffice1).map(o => `<option value="${o.id}" ${STATE.chartOffice2===o.id?'selected':''}>${escHtml((o.icon||'')+' '+o.name)}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="svg-wrap">${svgOfficeCompareChart(A, STATE.chartOffice1, STATE.chartOffice2, STATE.officeChartGran, target, capped)}</div>
    </div>`;

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🚀 النمو والتراجع (آخر 14 يوماً مقابل السابق)</h3>
        <span class="badge muted">الزخم الصافي</span>
      </div>
      <div class="small-note" style="margin-bottom:6px;">يمين (أخضر) = مكاتب تتصاعد بقوة • يسار (أحمر) = مكاتب تحتاج انتباهاً فورياً.</div>
      <div class="svg-wrap">${svgMomentumDiverging(A.officeEvolution)}</div>
    </div>`;

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">📉 المنحنيات المصغّرة للمكاتب (انقر لأي مكتب)</h3>
        <span class="badge muted">${A.officeEvolution.length} نشط</span>
      </div>
      <div class="spark-grid">
        ${A.officeEvolution.map(o => `
          <div class="spark-card ${STATE.chartOffice1===o.id?'active':''}" onclick="selectOfficeForChart('${o.id}')">
            <div class="spark-head">
              <span class="spark-title">${escHtml((o.icon||'📌') + ' ' + o.name)}</span>
              ${deltaBadgeHtml(o.growth, 0)}
            </div>
            ${svgMiniSparkline(o.spark, target)}
            <div class="spark-meta">
              <span class="small-note">آخر 14ي: <b>${fmtPct(o.avg14, 0)}</b></span>
              <span class="small-note">العام: ${fmtPct(o.avg, 0)}</span>
            </div>
          </div>
        `).join("")}
      </div>
    </div>`;

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🏆 ترتيب المكاتب (المتوسط العام مقابل آخر 7 أيام)</h3>
        <span class="badge muted">${A.sortedByPerf[0]?escHtml(A.sortedByPerf[0].name):''} الأعلى</span>
      </div>
      <div class="svg-wrap">${svgHorizontalBars(A.sortedByPerf.map(o => ({ label: (o.icon ? o.icon + " " : "") + o.name, val: o.avg, marker: o.a7 })), target, capped ? 1.1 : 1.5)}</div>
      <div class="chart-legend"><span><b style="color:#1D4ED8;">●</b> متوسط آخر 7 أيام</span><span><b style="color:#B91C1C;">---</b> هدف ${Math.round(target * 100)}%</span></div>
    </div>`;

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🎯 مصفوفة الأولوية: الوزن مقابل الأداء</h3>
        <span class="badge muted">انقر لأي مكتب</span>
      </div>
      <div class="small-note" style="margin-bottom:5px;">يكشف المكاتب عالية الوزن التي تقع في منطقة الأولوية القصوى (أسفل اليمين) مقارنة بأبطال القمة (أعلى اليمين).</div>
      <div class="svg-wrap">${svgPriorityQuadrant(A.officeStats, target, capped)}</div>
    </div>`;

    const corrs = computeOfficeCorrelations(A, capped);
    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🔬 خريطة حرارة المكاتب × آخر 14 يوماً</h3>
        <span class="badge muted">انقر لتفكيك العادات</span>
      </div>
      ${render14DayOfficeMatrix(A, target, capped)}
    </div>`;

    if (corrs.length) {
      const topC = corrs[0];
      html += `<div class="card" style="border-right:4px solid var(--blue);">
        <div class="card-head">
          <h3 class="card-title">🧠 العادة والمكتب القائد</h3>
          <button type="button" class="btn xs blue" onclick="selectDashSubTab('cause')">مختبر السبب والنتيجة ◀</button>
        </div>
        <div class="shield-box" style="background:var(--blue-bg);border-color:var(--blue);">
          أقوى مكتب رافع لبقية المنظومة حالياً هو <b>${escHtml((topC.office.icon||'') + ' ' + topC.office.name)}</b> (ارتباط <b>r = ${topC.r.toFixed(2)}</b> عبر ${topC.n} يوماً) — استقراره يرفع بقية المكاتب تلقائياً.
        </div>
        <div class="chips">
          ${corrs.slice(0, 6).map(c => `<button class="chip" onclick="openHabitDrillDownModal('${c.office.id}')">${escHtml(c.office.icon||'📌')} ${escHtml(c.office.name.replace('مكتب ',''))}: <b>${c.r.toFixed(2)}</b></button>`).join("")}
        </div>
      </div>`;
    }
  }

  // =========================================================================
  // SECTION C: BALANCE & RHYTHM (التوازن والإيقاع)
  // =========================================================================
  if (sub === "balance" || showAll) {
    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">⚖️ رادار التوازن الاستراتيجي للمحاور</h3>
        <span class="badge green">30ي مقابل الكلي</span>
      </div>
      <div class="small-note" style="margin-bottom:4px;">يقارن اتساع محاورك الاستراتيجية في آخر 30 يوماً مقابل المتوسط التاريخي الكلي.</div>
      ${svgAxesRadarChart(A.axesEvolution, capped)}
    </div>`;

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🗓️ إيقاع أيام الأسبوع (السبت ← الجمعة)</h3>
        ${bestDow ? `<span class="badge green">الأقوى: ${bestDow.label}</span>` : ""}
      </div>
      <div class="small-note" style="margin-bottom:6px;">يكشف نمط أدائك الأسبوعي وأي يوم يتكرر فيه الهبوط${worstDow ? ` (الأضعف حالياً: <b>${worstDow.label}</b> بـ ${fmtPct(worstDow.hAvg,0)})` : ""}.</div>
      <div class="svg-wrap">${svgWeekdayRhythmChart(A.dowStats, target)}</div>
    </div>`;

    const pc = A.periodCompare;
    const topGrow = [...A.officeEvolution].sort((a, b) => b.growth - a.growth)[0];
    const topDrop = [...A.officeEvolution].sort((a, b) => a.growth - b.growth)[0];
    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">⚖️ مقارنة فترتين (آخر 30 يوماً مقابل السابقة)</h3>
        <span class="badge muted">${pc.hasPrev ? 'مقارنة مكتملة' : 'قيد التراكم'}</span>
      </div>
      <div class="cmp-row v41-insight-tap" onclick="selectDashSubTab('timeline')"><span>متوسط العادات المرجّح ↖</span><span>${fmtPct(pc.prv30HAvg,1)} ← <b>${fmtPct(pc.cur30HAvg,1)}</b> ${pc.prv30HAvg!==null ? deltaBadgeHtml(pc.cur30HAvg - pc.prv30HAvg, 1) : ''}</span></div>
      <div class="cmp-row v41-insight-tap" onclick="selectDashSubTab('tasks')"><span>متوسط المهام اليومية ↖</span><span>${fmtPct(pc.prv30TAvg,1)} ← <b>${fmtPct(pc.cur30TAvg,1)}</b> ${(pc.cur30TAvg!==null && pc.prv30TAvg!==null) ? deltaBadgeHtml(pc.cur30TAvg - pc.prv30TAvg, 1) : ''}</span></div>
      <div class="cmp-row v41-insight-tap" onclick="openUnifiedInspector3D()"><span>المؤشر الموحّد (${hwPct}/${twPct}) ↖</span><span>${fmtPct(pc.prv30Uni,1)} ← <b>${fmtPct(pc.cur30Uni,1)}</b> ${pc.prv30Uni!==null ? deltaBadgeHtml(pc.cur30Uni - pc.prv30Uni, 1) : ''}</span></div>
      ${topGrow ? `<div class="cmp-row v41-insight-tap" onclick="openOfficeQuickPopup3D('${topGrow.id}')"><span>🚀 أكثر مكتب تحسّناً ↖</span><span><b>${escHtml(topGrow.name)}</b> ${deltaBadgeHtml(topGrow.growth, 0)}</span></div>` : ""}
      ${topDrop ? `<div class="cmp-row v41-insight-tap" onclick="openOfficeQuickPopup3D('${topDrop.id}')"><span>🔧 أكثر مكتب يحتاج تركيزاً ↖</span><span><b>${escHtml(topDrop.name)}</b> ${deltaBadgeHtml(topDrop.growth, 0)}</span></div>` : ""}
    </div>`;

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🟩 خريطة حرارة آخر 35 يوماً (انقر لأي يوم)</h3>
        <span class="badge muted">حتى ${shortDate(hmEnd)}</span>
      </div>
      <div class="hm-grid">
        ${hmDates.map(d => {
          const v = getDayHabitsWeighted(d, capped);
          let bg = "var(--card-alt)", col = "var(--muted)";
          if (v !== null) {
            if (v >= 1) { bg = "var(--green-bg)"; col = "var(--green)"; }
            else if (v >= 0.75) { bg = "var(--amber-bg)"; col = "var(--amber)"; }
            else { bg = "var(--red-bg)"; col = "var(--red)"; }
          }
          return `<div class="hm-cell" style="background:${bg};color:${col};" onclick="setSelectedDate('${d}');switchTab('habits')">
            <span class="hm-d">${getArDay(d).slice(0,3)} ${d.slice(8)}</span>
            <span class="hm-v">${v!==null?Math.round(v*100)+'%':'—'}</span>
          </div>`;
        }).join("")}
      </div>
    </div>`;

    const calYears = [...new Set([...A.availableYears, String(new Date().getFullYear())])].sort();
    const selCalYr = (STATE.annualCalYear && calYears.includes(STATE.annualCalYear)) ? STATE.annualCalYear : calYears[calYears.length - 1];
    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">📅 تقويم الاستمرارية السنوي (12 شهراً)</h3>
        <select style="width:96px;padding:4px 6px;font-size:11.5px;" onchange="STATE.annualCalYear=this.value;render()">
          ${calYears.map(y => `<option value="${y}" ${selCalYr===y?'selected':''}>${y}</option>`).join("")}
        </select>
      </div>
      <div class="small-note" style="margin-bottom:7px;">صورة بانورامية كاملة لالتزامك طوال السنة (انقر على أي يوم لفتحه).</div>
      ${renderAnnualConsistencyMatrix(selCalYr, target, capped)}
    </div>`;

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">📊 التوزيع الإحصائي للأيام (المتوسط مقابل الوسيط)</h3>
        <span class="badge muted">تحليل إحصائي</span>
      </div>
      <div class="svg-wrap">${svgDistributionHistogram(A.distBuckets, A.avgHabitsWeighted, A.medianHabits)}</div>
    </div>`;

    const hjStats = computeHijriMonthlyStats(A, capped);
    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🌙 الأداء حسب الأشهر الهجرية (أم القرى)</h3>
        ${hjStats.length ? `<span class="badge green">الأعلى: ${escHtml(hjStats[0].label)}</span>` : `<span class="badge muted">—</span>`}
      </div>
      <div class="small-note" style="margin-bottom:6px;">يقارن متوسط التزامك عبر الأشهر الهجرية المسجّلة (تعديل الرؤية الحالي: ${(Number(PREFS.hijriOffset)||0) >= 0 ? '+' : ''}${Number(PREFS.hijriOffset)||0} يوم).</div>
      ${hjStats.length ? `<div class="svg-wrap">${svgHorizontalBars(hjStats.slice(0, 12).map(x => ({ label: x.label + " (" + x.days + "ي)", val: x.avg })), target, capped ? 1.1 : 1.45)}</div>` : `<div class="small-note">لا توجد بيانات كافية لحساب الأشهر الهجرية في هذه الفترة.</div>`}
    </div>`;
  }

  // =========================================================================
  // SECTION E: FINANCE, SEASONS, FOCUS & RECORDS (المال والتركيز والإنجازات)
  // =========================================================================
  if (sub === "finance" || showAll) {
    const cur = getCurrency();
    const fin = A.finance;
    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">💰 التراكم المالي والإنفاق الذكي (قاعدة 24 ساعة)</h3>
        <span class="badge green">انضباط: ${fmtPct(fin.finDiscipline, 0)}</span>
      </div>
      <div class="chart-summary-row" style="margin-top:0;margin-bottom:9px;">
        <div class="chart-mini-stat"><span class="cms-l">الموفَّر (إلغاء)</span><span class="cms-v" style="color:var(--green)">${fin.totalSaved.toFixed(0)} ${escHtml(cur)}</span></div>
        <div class="chart-mini-stat"><span class="cms-l">المؤجَّل</span><span class="cms-v" style="color:var(--amber)">${fin.totalDeferred.toFixed(0)} ${escHtml(cur)}</span></div>
        <div class="chart-mini-stat"><span class="cms-l">المصروف</span><span class="cms-v" style="color:var(--red)">${fin.totalSpent.toFixed(0)} ${escHtml(cur)}</span></div>
      </div>
      <div class="svg-wrap">${svgFinanceChart(fin, cur)}</div>
    </div>`;

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🌦️ مقارنة الأداء عبر المواسم والسياقات</h3>
        <span class="badge muted">${A.seasonsStats.length} مواسم</span>
      </div>
      <div class="small-note" style="margin-bottom:5px;">يقارن مستوى التزامك بين الأيام العادية، رمضان، السفر، الامتحانات، والطوارئ.</div>
      <div class="svg-wrap">${svgSeasonsChart(A.seasonsStats, target)}</div>
    </div>`;

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">⏱️ تحليلات جلسات التركيز العميق</h3>
        <div style="display:flex;gap:5px;"><button class="btn xs secondary" onclick="openFocusTimerModal();FOCUS_TIMER.tabView='logs';renderFocusModalBody()">📜 السجل</button><button class="btn xs blue" onclick="openFocusTimerModal()">+ جلسة</button></div>
      </div>
      <div class="kpi-grid" style="margin-bottom:9px;">
        <div class="kpi-box"><span class="kpi-lbl">إجمالي وقت التركيز</span><span class="kpi-val">${A.focus.totalFocusMin} د</span><span class="kpi-sub">${(A.focus.totalFocusMin / 60).toFixed(1)} ساعة</span></div>
        <div class="kpi-box"><span class="kpi-lbl">عدد الجلسات المكتملة</span><span class="kpi-val">${A.focus.sessionsCount}</span><span class="kpi-sub">محفوظة ومُصدَّرة لـ Excel</span></div>
      </div>
      ${A.focus.byOffice.length ? svgHorizontalBars(A.focus.byOffice.slice(0, 8).map(x => ({
        label: x.label,
        val: x.mins / Math.max(1, A.focus.totalFocusMin),
        color: "#1D4ED8"
      })), 0, 1) : `<div class="small-note">استخدم زر «⏱️» في الشريط العلوي لتسجيل أول جلسة تركيز (بومودورو / قرآن / محاسبة) وسيظهر توزيعها هنا تلقائياً.</div>`}
    </div>`;

    const R = A.records;
    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🏅 سجل الأرقام القياسية ومعالم الإنجاز</h3>
        <span class="badge green">${A.milestones.filter(m => m.done).length}/${A.milestones.length}</span>
      </div>
      <div class="cmp-row v41-insight-tap" onclick="${R.bestDayRec ? `setSelectedDate('${R.bestDayRec.d}');switchTab('habits')` : "switchTab('habits')"}"><span>⭐ أعلى يوم أداءً ↖</span><b>${R.bestDayRec ? fmtPct(R.bestDayRec.v, 1) + ' (' + R.bestDayRec.d + ')' : '—'}</b></div>
      <div class="cmp-row v41-insight-tap" onclick="selectDashSubTab('timeline')"><span>📅 أعلى أسبوع أداءً ↖</span><b>${R.bestWeekRec ? fmtPct(R.bestWeekRec.hAvg, 1) + ' (' + R.bestWeekRec.label + ')' : '—'}</b></div>
      <div class="cmp-row v41-insight-tap" onclick="selectDashSubTab('timeline')"><span>🗓️ أعلى شهر أداءً ↖</span><b>${R.bestMonthRec ? fmtPct(R.bestMonthRec.hAvg, 1) + ' (' + R.bestMonthRec.label + ')' : '—'}</b></div>
      <div class="cmp-row v41-insight-tap" onclick="openStreakInspector3D()"><span>🔥 أطول سلسلة متواصلة ↖</span><b>${A.bestStreak} يوماً</b></div>
      <div class="divider"></div>
      <div class="milestone-grid">
        ${A.milestones.map((m, mi) => {
          const act = mi <= 1 ? "openStreakInspector3D()" : (mi === 4 ? "STATE.tab='rules';STATE.rulesSubTab='spending';syncTopbar();render()" : (mi === 5 ? "openFocusTimerModal()" : "selectDashSubTab('balance')"));
          return `<button type="button" class="ms-card v41-tap ${m.done ? 'done' : ''}" style="text-align:right;font-family:inherit;" onclick="${act}">
            <span class="ms-ico">${m.icon}</span>
            <div class="ms-txt"><span class="ms-t">${escHtml(m.title)} ${m.done ? '✓' : ''}</span><span class="ms-s">${escHtml(m.sub)}</span></div>
          </button>`;
        }).join("")}
      </div>
    </div>`;
  }

  // =========================================================================
  // SECTION D: TASKS, BLOCKERS & WHAT-IF SIMULATOR (المهام والمحاكي)
  // =========================================================================
  if (sub === "tasks" || showAll) {
    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">📈 منحنى تطور إنجاز المهام عبر الزمن</h3>
        <span class="badge blue">${A.taskSeries.length} يوماً</span>
      </div>
      <div class="svg-wrap">${svgTaskTrendChart(A.taskSeries, DB.settings.streakThreshold ?? 0.8)}</div>
    </div>`;

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🎯 أكثر المهام تكراراً (بعد توحيد المرادفات)</h3>
        <span class="badge green">${Object.keys(DB.aliasMap||{}).length} مرادف</span>
      </div>
      ${A.topTasks.length ? `<table class="mini-table">
        <thead><tr><th>المهمة الموحّدة</th><th>التكرار</th><th>المتوسط</th></tr></thead>
        <tbody>${A.topTasks.map(t => `<tr><td>${escHtml(shortHabitName(t.name))}</td><td><b>${t.count}</b></td><td><span class="badge ${t.avg>=target?'green':(t.avg>=0.7?'amber':'red')}">${fmtPct(t.avg,0)}</span></td></tr>`).join("")}</tbody>
      </table>` : `<div class="small-note">لا توجد مهام مسجلة في هذه الفترة.</div>`}
    </div>`;

    const blockerList = Object.entries(A.blockerCounts).sort((a,b) => b[1] - a[1]);
    const energyList = Object.entries(A.energyStats);
    html += `<div class="card">
      <div class="card-head"><h3 class="card-title">🧱 تشخيص أسباب التعثر وأثر الطاقة</h3></div>
      ${blockerList.length ? svgHorizontalBars(blockerList.map(([b, c]) => ({
        label: b.length > 18 ? b.slice(0, 17) + "…" : b,
        val: c / Math.max(1, blockerList.reduce((s, x) => s + x[1], 0)),
        color: "#DC2626"
      })), 0, 1) : `<div class="small-note">لم تُسجَّل أسباب تعثر في هذه الفترة — سجّلها من تبويب «المهام» ليظهر التحليل هنا تلقائياً.</div>`}
      ${energyList.length ? `<div class="divider"></div><div class="chips">${energyList.map(([e, st]) => `<span class="badge blue">طاقة ${escHtml(e)}: ${fmtPct(st.sum/st.count,0)} (${st.count}ي)</span>`).join("")}</div>` : ""}
    </div>`;

    html += `<div class="card">
      <div class="card-head">
        <h3 class="card-title">🧪 محاكي الأثر الفوري للتحسين</h3>
        <button class="btn sm secondary" onclick="STATE.simWeak1=20;STATE.simWeak2=15;render()">إعادة تعيين</button>
      </div>
      <label class="flbl">رفع أضعف مكتب (${weak1?escHtml(weak1.name):'—'}): <b>+${STATE.simWeak1}%</b></label>
      <input type="range" min="0" max="60" step="5" value="${STATE.simWeak1}" oninput="STATE.simWeak1=Number(this.value);render()" style="width:100%;accent-color:var(--accent);margin-bottom:8px;">
      <label class="flbl">رفع ثاني أضعف مكتب (${weak2?escHtml(weak2.name):'—'}): <b>+${STATE.simWeak2}%</b></label>
      <input type="range" min="0" max="60" step="5" value="${STATE.simWeak2}" oninput="STATE.simWeak2=Number(this.value);render()" style="width:100%;accent-color:var(--accent);margin-bottom:10px;">
      <div class="kpi-grid">
        <div class="kpi-box">
          <span class="kpi-lbl">متوسط المكاتب المتوقع</span>
          <span class="kpi-val" style="color:var(--green)">${fmtPct(simHabits, 1)}</span>
          <span class="kpi-sub">أثر صافي: +${fmtPct(deltaH, 1)}</span>
        </div>
        <div class="kpi-box">
          <span class="kpi-lbl">الموحد المرجّح الجديد</span>
          <span class="kpi-val" style="color:var(--green)">${fmtPct(simUnified, 1)}</span>
          <span class="kpi-sub">حالياً: ${fmtPct(A.unifiedScore, 1)}</span>
        </div>
      </div>
    </div>`;
  }

  if (sub === "cause" || showAll) {
    html += renderCauseEffectSection(A, capped);
  }

  return html;
}


// --- V49.0 SVG MEMOIZATION LAYER (#16) ---
(function installV49SvgMemo() {
  window._V49_CHARTS_READY = true;
  const SVG_MEMO_CACHE = new Map();
  const MAX_SVG = (typeof OFF11_CONST !== "undefined" && OFF11_CONST.SVG_MEMO_MAX) || 32;
  const fns = [
    "svgDailyTrendChart", "svgWeeklyTrendChart", "svgMonthlyChart",
    "svgMonthlyQualityTiers", "svgOfficeCompareChart", "svgMomentumDiverging",
    "svgAxesRadarChart", "svgWeekdayRhythmChart", "svgTaskTrendChart",
    "svgFinanceChart", "svgPriorityQuadrant", "svgDistributionHistogram",
    "renderAnnualConsistencyMatrix", "render14DayOfficeMatrix"
  ];
  for (const fnName of fns) {
    const orig = window[fnName];
    if (typeof orig !== "function" || orig._v49Memo) continue;
    const wrapped = function() {
      let key;
      try {
        const argSig = Array.from(arguments).map(a => (a && typeof a === "object") ? (Array.isArray(a) ? "A" + a.length : "O") : String(a)).join("|");
        key = `${fnName}|${DB_REV}|${STATE.metricMode}|${STATE.periodFilter}|${STATE.chartYearFilter}|${STATE.chartOffice1}|${STATE.chartOffice2}|${STATE.officeChartGran}|${argSig}`;
      } catch (e) { return orig.apply(this, arguments); }
      const hit = typeof v49LruGet === "function" ? v49LruGet(SVG_MEMO_CACHE, key) : SVG_MEMO_CACHE.get(key);
      if (hit !== undefined) return hit;
      const out = orig.apply(this, arguments);
      if (typeof v49LruSet === "function") v49LruSet(SVG_MEMO_CACHE, key, out, MAX_SVG);
      else SVG_MEMO_CACHE.set(key, out);
      return out;
    };
    wrapped._v49Memo = true;
    window[fnName] = wrapped;
  }
})();
