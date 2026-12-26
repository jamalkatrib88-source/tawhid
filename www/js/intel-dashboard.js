/* طبقة الذكاء البصري والمعلوماتي AL-MIZAN V67.0 (Next-Generation Visual & Knowledge Intelligence):
   - بطاقة «الموجز المعرفي» التحريرية: حلقة إتقان SVG تفاعلية + أولوية الخطوة التالية + مؤشرات فورية
   - خريطة الإتقان التفاعلية للتخصصات الثمانية (الضغط على أي تخصص يفتحه مباشرةً)
   - محرك الروابط الدلالية المحلية (Offline Semantic Backlinks) لاكتشاف الدراسات المرتبطة داخل القارئ بلا تكلفة API
   - أداة مقارنة مرجعين أو معيارين جنباً إلى جنب (Side-by-Side Comparison Matrix)
   - خط زمني بصري للنشاط المعرفي (Activity Timeline) + محلّل الأوامر الطبيعية الأوفلاين */
window.GoldIntel = (() => {
  'use strict';

  const { escapeHtml, normalizeArabic, estimateReadTimeLabel, countWords } = window.GoldCore;

  const SHORTCUT_CATALOG = [
    { id: 'search', ico: 'command', label: 'بحث وأوامر' },
    { id: 'gloss', ico: 'glossary', label: 'المعجم الموحد' },
    { id: 'sm2', ico: 'repeat', label: 'مراجعة SM-2' },
    { id: 'sync', ico: 'sync', label: 'مزامنة ذكية' },
    { id: 'import', ico: 'upload', label: 'استيراد PDF' },
    { id: 'night', ico: 'moon', label: 'ليلي / نهاري' }
  ];

  const SUGGESTED_COMMANDS = [
    { label: 'المعجم المحاسبي', q: 'المعجم' },
    { label: 'قارن مرجعين', q: 'قارن' },
    { label: 'معيار IFRS 15', q: 'IFRS 15' },
    { label: 'معيار IAS 2', q: 'IAS 2' },
    { label: 'ثروة الأمم', q: 'ثروة الأمم' },
    { label: 'مزامنة ذكية', q: 'مزامنة' }
  ];

  function parseNaturalCommand(rawInput) {
    const q = normalizeArabic(String(rawInput || '').trim());
    if (q.length < 2) return null;

    if (/(?:معجم|قاموس|مصطلحات|glossary)/i.test(q) && q.length < 24) {
      return { id: 'cmd-gloss', ico: 'glossary', title: 'فتح المعجم الموحد للمصطلحات والمعايير', sub: 'بحث فوري أوفلاين في المصطلحات والمعايير', action: 'open_glossary' };
    }
    if (/(?:مقارنه|قارن|compare)/i.test(q) && q.length < 24) {
      return { id: 'cmd-compare', ico: 'compare', title: 'فتح أداة مقارنة مرجعين جنباً إلى جنب', sub: 'مقارنة فورية للمصطلحات والأفكار', action: 'open_compare' };
    }
    if (/(?:وضع ليلي|الليلي|داكن|نهاري|فاتح|dark mode|light mode)/i.test(q)) {
      return { id: 'cmd-night', ico: 'moon', title: 'تبديل الوضع الليلي / النهاري فوراً', sub: 'أمر مظهر سريع', action: 'toggle_night' };
    }
    if (/(?:مزامنه|سحابه|غوغل درايف|sync)/i.test(q)) {
      return { id: 'cmd-sync', ico: 'sync', title: 'تشغيل المزامنة الذكية مع سحابة غوغل', sub: 'دمج آمن كاشف للتعارضات', action: 'smart_sync' };
    }
    if (/(?:نسخه احتياطيه|نسخ احتياطي|backup|تصدير)/i.test(q)) {
      return { id: 'cmd-backup', ico: 'database', title: 'الانتقال إلى النسخ الاحتياطي الموثّق (SHA-256)', sub: 'نقاط الاستعادة وصحة التخزين', action: 'open_backup' };
    }
    if (/(?:مراجعه|بطاقات|sm2|اقتباسات)/i.test(q)) {
      return { id: 'cmd-sm2', ico: 'repeat', title: 'فتح جلسة المراجعة المتباعدة (SM-2)', sub: 'بطاقاتك واقتباساتك المستحقة', action: 'open_sm2' };
    }
    if (/(?:استيراد|ملف pdf|اضف كتاب|import)/i.test(q)) {
      return { id: 'cmd-imp', ico: 'upload', title: 'استيراد كتاب PDF / EPUB / Word', sub: 'مع استخراج بطاقات SM-2 مجاناً', action: 'open_import' };
    }
    if (/(?:فحص منظومي|فحص النظام|audit)/i.test(q)) {
      return { id: 'cmd-audit', ico: 'health', title: 'تشغيل الفحص المنظومي الشامل', sub: 'سلامة البيانات والكاش والأمان', action: 'run_audit' };
    }
    return null;
  }

  function computeSmartRecommendations({ disciplines, essays, prefs, excerptsList }) {
    const recs = [];
    const readIds = new Set(prefs.readIds || []);
    const progMap = prefs.progressMap || {};

    const dueCards = (excerptsList || []).filter((ex) => !(prefs.sm2DueMap && prefs.sm2DueMap[ex.id]) || prefs.sm2DueMap[ex.id] <= Date.now());
    if (dueCards.length > 0) {
      recs.push({
        type: 'sm2', ico: 'repeat', badge: `${dueCards.length} بطاقة مستحقة`,
        title: 'راجع اقتباساتك المستحقة اليوم في SM-2',
        sub: 'تثبيت علمي متباعد خلال دقيقتين فقط'
      });
    }

    const inProg = essays
      .filter((e) => !readIds.has(e.id) && (Number(progMap[e.id]) || 0) >= 10 && (Number(progMap[e.id]) || 0) < 85)
      .sort((a, b) => (Number(progMap[b.id]) || 0) - (Number(progMap[a.id]) || 0));
    if (inProg.length) {
      const rem = 100 - (Number(progMap[inProg[0].id]) || 0);
      recs.push({
        type: 'article', ico: 'paper', article: inProg[0],
        badge: `متبقٍ ${rem}%`,
        title: `أكمل قراءة: ${inProg[0].title}`,
        sub: 'أنت قريب جداً من إتمام هذه الدراسة'
      });
    }

    let lowestDisc = null, lowestPct = 101;
    for (const d of disciplines) {
      const list = essays.filter((e) => e.pillar === d.id);
      if (!list.length) continue;
      const done = list.filter((e) => readIds.has(e.id)).length;
      const pct = Math.round((done / list.length) * 100);
      if (pct < lowestPct) { lowestPct = pct; lowestDisc = d; }
    }
    if (lowestDisc) {
      const pick = essays.find((e) => e.pillar === lowestDisc.id && !readIds.has(e.id));
      if (pick) {
        recs.push({
          type: 'article', ico: 'sparkles', article: pick,
          badge: `توازن معرفي • ${lowestPct}%`,
          title: pick.title,
          sub: `مقترح من قسم «${lowestDisc.short}» لتوسيع إتقانك`
        });
      }
    }
    return recs.slice(0, 3);
  }

  // 1. الموجز المعرفي التنفيذي (Editorial Sovereign Hero Brief — يجيب فوراً: أين أنا؟ ما المهم؟ ماذا أفعل الآن؟)
  function buildEditorialBriefHtml({ disciplines, essays, prefs, savedCount, excerptsList, pendingSync }) {
    const readIds = new Set(prefs.readIds || []);
    const totalDone = essays.filter((e) => readIds.has(e.id)).length;
    const overallPct = essays.length ? Math.round((totalDone / essays.length) * 100) : 0;
    const readMin = Math.round((Number(prefs.readingSeconds) || 0) / 60);
    const listenMin = Math.round((Number(prefs.listeningSeconds) || 0) / 60);
    const dueCnt = (excerptsList || []).filter((ex) => !(prefs.sm2DueMap && prefs.sm2DueMap[ex.id]) || prefs.sm2DueMap[ex.id] <= Date.now()).length;

    const r = 34;
    const circ = 2 * Math.PI * r;
    const dashOff = circ - (overallPct / 100) * circ;

    const recs = computeSmartRecommendations({ disciplines, essays, prefs, excerptsList });
    const topRec = recs[0] || null;
    const dateStr = new Date().toLocaleDateString('ar-SY', { weekday: 'long', day: 'numeric', month: 'long' });

    return {
      topRec,
      html: `
        <div class="hero-brief">
          <div class="hero-top">
            <div class="hero-ring-wrap" title="نسبة الإتقان الكلية">
              <svg width="84" height="84" viewBox="0 0 84 84" class="mastery-ring" role="img" aria-label="إتقان ${overallPct}%">
                <circle cx="42" cy="42" r="${r}" fill="none" stroke="currentColor" stroke-opacity="0.12" stroke-width="7"/>
                <circle cx="42" cy="42" r="${r}" fill="none" stroke="var(--accent)" stroke-width="7" stroke-linecap="round"
                  stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOff.toFixed(1)}" transform="rotate(-90 42 42)"/>
              </svg>
              <div class="hero-ring-val"><strong>${overallPct}%</strong><span>إتقان</span></div>
            </div>
            <div class="hero-meta">
              <span class="hero-eyebrow">${escapeHtml(dateStr)}</span>
              <h2 class="hero-heading">الموجز المعرفي الشخصي</h2>
              <div class="hero-kpis">
                <span class="hk-chip"><strong>${totalDone}/${essays.length}</strong> دراسة</span>
                <span class="hk-chip"><strong>${savedCount}</strong> محفوظ</span>
                <span class="hk-chip"><strong>${readMin + listenMin}د</strong> تعلّم</span>
                ${dueCnt > 0 ? `<span class="hk-chip warn"><strong>${dueCnt}</strong> مستحق SM-2</span>` : ''}
                ${pendingSync > 0 ? `<span class="hk-chip warn"><strong>${pendingSync}</strong> بانتظار المزامنة</span>` : ''}
              </div>
            </div>
          </div>
          ${topRec ? `
            <button type="button" class="hero-next-action" id="heroNextActionBtn">
              <span class="hna-ico">${window.GoldIcons ? window.GoldIcons.svg(topRec.ico || 'sparkles', 18) : ''}</span>
              <span class="hna-body">
                <span class="hna-kicker">الأولوية المقترحة الآن • ${escapeHtml(topRec.badge)}</span>
                <strong>${escapeHtml(topRec.title)}</strong>
              </span>
              <span class="hna-go">ابدأ ←</span>
            </button>` : ''}
        </div>`
    };
  }

  // 2. مخطط إتقان التخصصات التفاعلي (قابل للنقر لفتح أي تخصص!)
  function buildMasteryAnalyticsHtml({ disciplines, essays, prefs, savedCount, excerptsCount }) {
    const readIds = new Set(prefs.readIds || []);
    const readMin = Math.round((Number(prefs.readingSeconds) || 0) / 60);
    const listenMin = Math.round((Number(prefs.listeningSeconds) || 0) / 60);

    const rows = disciplines.map((d) => {
      const list = essays.filter((e) => e.pillar === d.id);
      const done = list.filter((e) => readIds.has(e.id)).length;
      const pct = list.length ? Math.round((done / list.length) * 100) : 0;
      const ico = window.GoldIcons ? window.GoldIcons.forDiscipline(d.id, 15) : '';
      return `
        <button type="button" class="matrix-row" data-jump-disc="${d.id}">
          <span class="mx-label">${ico}<span>${escapeHtml(d.short)}</span></span>
          <span class="mx-bar"><span class="mx-fill" style="width:${Math.max(pct > 0 ? 4 : 0, pct)}%; background:${d.color};"></span></span>
          <span class="mx-pct">${pct}%</span>
        </button>`;
    }).join('');

    return `
      <div class="grid-3" style="margin-bottom:10px;">
        <div class="kpi-tile-sm"><strong class="tnum">${readMin}د</strong><span>قراءة مركّزة</span></div>
        <div class="kpi-tile-sm"><strong class="tnum">${listenMin}د</strong><span>استماع صوتي</span></div>
        <div class="kpi-tile-sm"><strong class="tnum">${savedCount} / ${excerptsCount}</strong><span>محفوظ / اقتباس</span></div>
      </div>
      <div class="matrix-box">${rows}</div>`;
  }

  // 3. خط زمني بصري للنشاط المعرفي الأخير (Activity Timeline)
  function buildActivityTimelineHtml(readHistory, prefs) {
    const items = (readHistory || []).filter((h) => h && h.article).slice(0, 6);
    if (!items.length) {
      return '<div class="empty-state-v67"><div class="es-ico">' + (window.GoldIcons ? window.GoldIcons.svg('timeline', 26) : '') + '</div><strong>سجل النشاط فارغ بعد</strong><p class="muted-sm">ابدأ بقراءة أي دراسة أو فصل كتاب ليظهر مسارك الزمني هنا.</p></div>';
    }
    return `<div class="timeline-list">${items.map((h) => {
      const a = h.article;
      const pct = Math.min(100, Number((prefs.progressMap || {})[a.id]) || ((prefs.readIds || []).includes(a.id) ? 100 : 10));
      const dt = h.updatedAt ? new Date(h.updatedAt).toLocaleDateString('ar', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
      return `
        <button type="button" class="tl-row" data-tl-id="${escapeHtml(a.id)}">
          <span class="tl-node ${pct >= 85 ? 'done' : ''}"></span>
          <span class="tl-content">
            <strong>${escapeHtml(a.title.slice(0, 56))}</strong>
            <span class="tl-meta"><span>${escapeHtml(dt)}</span><span>${pct >= 85 ? 'مكتمل ✓' : `${pct}% قراءة`}</span></span>
          </span>
        </button>`;
    }).join('')}</div>`;
  }

  // 4. محرك الروابط الدلالية المحلية (Offline Semantic Backlinks — يكتشف الدراسات والمعايير المرتبطة بما تقرؤه!)
  function findRelatedMaterials(article, allMaterials, topK = 5) {
    if (!article || !window.GoldRAG || !Array.isArray(allMaterials)) return { materials: [], ifrs: [] };
    const querySeed = `${article.title || ''} ${(article.subtitle || '')} ${(article.body || '').slice(0, 220)}`;
    const others = allMaterials.filter((m) => m && m.id !== article.id && m.body && m.body.length > 80);
    const hits = window.GoldRAG.searchLibrary(querySeed, others, topK).map((h) => h.article);

    // اكتشاف معايير IFRS ذات الصلة المباشرة بالنص
    const bodyNorm = normalizeArabic(`${article.title || ''} ${(article.body || '').slice(0, 3500)}`);
    const relIfrs = (window.GOLD_IFRS_MATRIX || []).filter((m) => {
      const codeNorm = normalizeArabic(m.code);
      const nameTok = normalizeArabic(m.name).split(/\s+/).find((w) => w.length >= 5) || '';
      return bodyNorm.includes(codeNorm) || (nameTok && bodyNorm.includes(nameTok));
    }).slice(0, 4);

    return { materials: hits, ifrs: relIfrs };
  }

  // 5. أداة المقارنة البصرية جنباً إلى جنب (Side-by-Side Comparison Matrix — أوفلاين 100%)
  function buildSideBySideComparisonHtml(artA, artB) {
    if (!artA || !artB) return '';
    const wA = countWords(artA.body || ''), wB = countWords(artB.body || '');
    const gloss = window.GOLD_OFFLINE_GLOSSARY || [];
    const normA = normalizeArabic(`${artA.title} ${artA.body || ''}`);
    const normB = normalizeArabic(`${artB.title} ${artB.body || ''}`);
    const tA = new Set(gloss.filter((g) => normA.includes(normalizeArabic(g.ar)) || normA.includes(normalizeArabic(g.en))).map((g) => g.ar));
    const tB = new Set(gloss.filter((g) => normB.includes(normalizeArabic(g.ar)) || normB.includes(normalizeArabic(g.en))).map((g) => g.ar));
    const shared = Array.from(tA).filter((t) => tB.has(t));
    const onlyA = Array.from(tA).filter((t) => !tB.has(t)).slice(0, 8);
    const onlyB = Array.from(tB).filter((t) => !tA.has(t)).slice(0, 8);

    const axisRows = [
      ['1. المحور والموضوع', artA.category || artA.source || 'عام', artB.category || artB.source || 'عام'],
      ['2. المصدر والتوثيق', `${artA.author || 'محلي'} (${artA.year || '2026'})`, `${artB.author || 'محلي'} (${artB.year || '2026'})`],
      ['3. الحجم والعمق', `${wA} كلمة • ${estimateReadTimeLabel(artA.body || '')}`, `${wB} كلمة • ${estimateReadTimeLabel(artB.body || '')}`],
      ['4. مفاهيم منفردة', onlyA.slice(0, 4).join('، ') || '—', onlyB.slice(0, 4).join('، ') || '—']
    ];
    const axisHtml = `<div class="stack" style="margin-top:9px;">${axisRows.map(([ax, va, vb]) => `<div class="mt-card"><strong style="font-size:0.78rem; color:var(--accent-ink); display:block; margin-bottom:4px;">${ax}</strong><div class="grid-2"><div class="muted-sm"><strong>الأول:</strong> ${escapeHtml(va)}</div><div class="muted-sm"><strong>الثاني:</strong> ${escapeHtml(vb)}</div></div></div>`).join('')}</div>`;
    return `
      <div class="compare-grid">
        <div class="compare-col">
          <span class="pill">المرجع الأول</span>
          <h4>${escapeHtml(artA.title)}</h4>
          <div class="muted-sm">${wA} كلمة • ${estimateReadTimeLabel(artA.body || '')}</div>
          <div class="cmp-tags">${onlyA.length ? onlyA.map((t) => `<span class="cmp-tag">${escapeHtml(t)}</span>`).join('') : '<span class="muted-sm">لا مفاهيم منفردة مرصودة</span>'}</div>
        </div>
        <div class="compare-col">
          <span class="pill open">المرجع الثاني</span>
          <h4>${escapeHtml(artB.title)}</h4>
          <div class="muted-sm">${wB} كلمة • ${estimateReadTimeLabel(artB.body || '')}</div>
          <div class="cmp-tags">${onlyB.length ? onlyB.map((t) => `<span class="cmp-tag">${escapeHtml(t)}</span>`).join('') : '<span class="muted-sm">لا مفاهيم منفردة مرصودة</span>'}</div>
        </div>
      </div>
      <div class="mt-card" style="margin-top:9px;">
        <strong style="font-size:0.82rem; color:var(--accent-ink); display:block; margin-bottom:5px;">🔗 المفاهيم المشتركة بين المرجعين (${shared.length})</strong>
        <div class="cmp-tags">${shared.length ? shared.slice(0, 14).map((t) => `<span class="cmp-tag shared">${escapeHtml(t)}</span>`).join('') : '<span class="muted-sm">تخصصان متكاملان بمفاهيم مستقلة.</span>'}</div>
      </div>${axisHtml}`;
  }

  return {
    SHORTCUT_CATALOG,
    SUGGESTED_COMMANDS,
    parseNaturalCommand,
    computeSmartRecommendations,
    buildEditorialBriefHtml,
    buildMasteryAnalyticsHtml,
    buildActivityTimelineHtml,
    findRelatedMaterials,
    buildSideBySideComparisonHtml
  };
})();
