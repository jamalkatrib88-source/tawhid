/* محرك الكتب الكاملة والأبحاث المحكّمة AL-MIZAN V61.0:
   - لا بطاقات تعريفية من 4 أسطر أبداً! فقط كتب كاملة حقيقية بفصولها + أبحاث ومقالات طويلة (>= 1,500 حرف)
   - 1) كتب جامعية رسمية مفتوحة OpenStax (رخصة CC-BY 4.0 — 6 كتب كبرى في المحاسبة والمالية والاقتصاد)
   - 2) كتب Project Gutenberg الكاملة (نص كامل مئات الآلاف من الكلمات مقسّمة فصولاً آلياً!)
   - 3) كتب Wikibooks المفتوحة (فصول كاملة عبر MediaWiki API)
   - 4) أبحاث ومقالات علمية طويلة كاملة (ويكيبيديا العربية العلمية + arXiv HTML + DOAJ + OpenAlex المفتوح) */
window.GoldAcademic = (() => {
  'use strict';

  const NOISE_RE = new RegExp([
    'أغنية', 'أغاني', 'موسيقى', 'رواية', 'قصيدة', 'فيلم', 'مسلسل', 'مباراة', 'خبر عاجل', 'بيان صحفي',
    'بنك العراق', 'بنك الجزائر', 'أسعار الصرف اليوم', 'سعر الدولار اليوم',
    '\\blyrics\\b', '\\bsong\\b', '\\balbum\\b', '\\bmusic\\b', '\\bnovel\\b', '\\bfiction\\b',
    '\\bpoetry\\b', '\\bromance\\b', '\\bthriller\\b', '\\bcomic\\b', '\\bpress release\\b', '\\bbreaking news\\b'
  ].join('|'), 'i');

  const CURATED_FULL_BOOKS = [
    { id: 'guten-acc-modern', pillar: 'accounting', kind: 'gutenberg', gutenId: 33490, title: 'المحاسبة الحديثة وتقييم الأصول (Modern Accounting — H. R. Hatfield)', author: 'Henry Rand Hatfield (جامعة كاليفورنيا)', year: '1909', pages: '380 صفحة • نص كامل', lang: 'en', subtitle: 'كتاب جامعي كامل في الميزانية، تقييم الأصول الثابتة والمتداولة، الإهلاك، الأرباح الرأسمالية، والشهرة.' },
    { id: 'guten-bookkeeping', pillar: 'accounting', kind: 'gutenberg', gutenId: 40074, title: 'أصول القيد المزدوج ومسك الدفاتر (Bookkeeping & Accounting — George Lisle)', author: 'George Lisle', year: '1906', pages: '320 صفحة • نص كامل', lang: 'en', subtitle: 'شرح تفصيلي كامل لنظام القيد المزدوج، دفتر الأستاذ، التسويات الجردية، والميزانية الختامية.' },
    { id: 'wb-accountancy', pillar: 'accounting', kind: 'wikibook', wbBook: 'Accountancy', wbLang: 'en', title: 'موسوعة المحاسبة المالية المفتوحة (Wikibooks — Accountancy)', author: 'مشروع Wikibooks المفتوح', year: '2026', pages: 'فصول كاملة مفتوحة', lang: 'en', subtitle: 'كتاب مفتوح متعدد الفصول يغطي القيد المزدوج، القوائم الأربع، التسويات، والمبادئ المحاسبية.' },

    { id: 'guten-acc-theory-paton', pillar: 'theory', kind: 'gutenberg', gutenId: 65502, title: 'أصول ونظرية المحاسبة (Principles of Accounting — Paton & Stevenson)', author: 'William A. Paton & Russell A. Stevenson', year: '1918', pages: '680 صفحة • نص كامل', lang: 'en', subtitle: 'الكتاب المؤسس لنظرية الوحدة المحاسبية (Entity Theory) وأسس القياس والاعتراف بالدخل ورأس المال.' },
    { id: 'guten-cole-accounts', pillar: 'theory', kind: 'gutenberg', gutenId: 49940, title: 'الحسابات: بناؤها وتفسيرها النظري (Accounts: Their Construction & Interpretation)', author: 'William Morse Cole (جامعة هارفارد)', year: '1908', pages: '360 صفحة • نص كامل', lang: 'en', subtitle: 'مرجع جامعة هارفارد الكلاسيكي الكامل في تفسير القوائم المالية ونظرية التكلفة والإهلاك والاحتياطيات.' },

    { id: 'guten-cost-acc', pillar: 'managerial', kind: 'gutenberg', gutenId: 58302, title: 'محاسبة التكاليف: المبادئ والتطبيق (Cost Accounting — Jordan & Harris)', author: 'John P. Jordan & Gould L. Harris', year: '1920', pages: '520 صفحة • نص كامل', lang: 'en', subtitle: 'كتاب كامل في محاسبة التكاليف الصناعية، توزيع التكاليف غير المباشرة، ومراقبة المواد والأجور.' },
    { id: 'guten-factory-cost', pillar: 'managerial', kind: 'gutenberg', gutenId: 59099, title: 'حسابات المصانع والتكاليف الإنتاجية (Factory Accounts — Garcke & Fells)', author: 'Emile Garcke & John Manger Fells', year: '1893', pages: '290 صفحة • نص كامل', lang: 'en', subtitle: 'أول كتاب مرجعي كامل في ربط محاسبة التكاليف بدفتر الأستاذ العام ومراقبة الإنتاج.' },

    { id: 'guten-sci-mgmt', pillar: 'systems', kind: 'gutenberg', gutenId: 6435, title: 'مبادئ الإدارة العلمية وهندسة النظم (Principles of Scientific Management)', author: 'Frederick Winslow Taylor', year: '1911', pages: '160 صفحة • نص كامل', lang: 'en', subtitle: 'الكتاب الذي أسس هندسة الإجراءات والرقابة التشغيلية وقياس الأداء القياسي في الشركات.' },
    { id: 'wb-finance-sys', pillar: 'systems', kind: 'wikibook', wbBook: 'Principles_of_Finance', wbLang: 'en', title: 'مبادئ الإدارة المالية والرقابة (Wikibooks — Principles of Finance)', author: 'مشروع Wikibooks المفتوح', year: '2026', pages: 'فصول كاملة مفتوحة', lang: 'en', subtitle: 'كتاب مفتوح متعدد الفصول في التخطيط المالي، إدارة رأس المال العامل، والرقابة المالية.' },

    { id: 'guten-bond-invest', pillar: 'markets', kind: 'gutenberg', gutenId: 19337, title: 'مبادئ الاستثمار في السندات (The Principles of Bond Investment)', author: 'Lawrence Chamberlain', year: '1911', pages: '550 صفحة • نص كامل', lang: 'en', subtitle: 'مرجع شامل كامل في تحليل السندات السيادية وسندات الشركات والعائد والمخاطر الائتمانية.' },
    { id: 'guten-corp-fin', pillar: 'markets', kind: 'gutenberg', gutenId: 45412, title: 'التمويل المؤسسي وهيكلة الشركات (Corporation Finance — Edward S. Mead)', author: 'Edward Sherwood Mead (جامعة بنسلفانيا)', year: '1912', pages: '480 صفحة • نص كامل', lang: 'en', subtitle: 'كتاب جامعي كامل في تأسيس الشركات، إصدار الأسهم والسندات، سياسة التوزيعات، وإعادة الهيكلة.' },

    { id: 'guten-wealth-nations', pillar: 'macro', kind: 'gutenberg', gutenId: 3300, title: 'ثروة الأمم — النص الكامل (The Wealth of Nations — Adam Smith)', author: 'Adam Smith (آدم سميث)', year: '1776', pages: '380,000 كلمة • 32+ فصلاً', lang: 'en', subtitle: 'النص الكامل الأصلي لثروة الأمم مقسّماً إلى فصول كاملة قابلة للترجمة والاستماع.' },
    { id: 'guten-ricardo', pillar: 'macro', kind: 'gutenberg', gutenId: 33310, title: 'مبادئ الاقتصاد السياسي والضرائب (David Ricardo — النص الكامل)', author: 'David Ricardo (ديفيد ريكاردو)', year: '1817', pages: '150,000 كلمة • نص كامل', lang: 'en', subtitle: 'النص الكامل في نظرية القيمة، الريع، الأرباح، الضرائب، والميزة النسبية في التجارة الدولية.' },
    { id: 'guten-marshall', pillar: 'macro', kind: 'gutenberg', gutenId: 40077, title: 'مبادئ الاقتصاد (Principles of Economics — Alfred Marshall)', author: 'Alfred Marshall (ألفريد مارشال)', year: '1890', pages: '310,000 كلمة • نص كامل', lang: 'en', subtitle: 'الكتاب المؤسس للاقتصاد الجزئي الحديث ومنحنيات العرض والطلب والمرونة وتوازن الأسواق.' },
    { id: 'guten-mill', pillar: 'macro', kind: 'gutenberg', gutenId: 30107, title: 'مبادئ الاقتصاد السياسي (John Stuart Mill — النص الكامل)', author: 'John Stuart Mill (جون ستيوارت ميل)', year: '1848', pages: '360,000 كلمة • نص كامل', lang: 'en', subtitle: 'الكتاب المرجعي الكامل في الإنتاج والتوزيع والتبادل والسياسة الاقتصادية.' },
    { id: 'wb-macro', pillar: 'macro', kind: 'wikibook', wbBook: 'Macroeconomics', wbLang: 'en', title: 'كتاب الاقتصاد الكلي المفتوح (Wikibooks — Macroeconomics)', author: 'مشروع Wikibooks المفتوح', year: '2026', pages: 'فصول كاملة مفتوحة', lang: 'en', subtitle: 'فصول مفتوحة كاملة في الناتج المحلي GDP، التضخم، السياسة المالية، والنمو الاقتصادي.' },

    { id: 'guten-lombard', pillar: 'banking', kind: 'gutenberg', gutenId: 4359, title: 'شارع لومبارد: تشريح البنوك المركزية وسوق المال (Lombard Street)', author: 'Walter Bagehot (والتر باجهوت)', year: '1873', pages: '95,000 كلمة • 13 فصلاً', lang: 'en', subtitle: 'الكتاب الذي صاغ قاعدة المقرض الأخير (Lender of Last Resort) للبنوك المركزية.' },
    { id: 'guten-money-jevons', pillar: 'banking', kind: 'gutenberg', gutenId: 13626, title: 'النقود وآلية التبادل المصرفي (Money and the Mechanism of Exchange)', author: 'William Stanley Jevons', year: '1875', pages: '110,000 كلمة • 26 فصلاً', lang: 'en', subtitle: 'دراسة مرجعية كاملة حول نشأة النقود والأوراق المصرفية وغرف المقاصة البنكية.' },
    { id: 'guten-fisher-money', pillar: 'banking', kind: 'gutenberg', gutenId: 37811, title: 'القوة الشرائية للنقود ومعادلة التبادل (The Purchasing Power of Money)', author: 'Irving Fisher (إيرفينغ فيشر)', year: '1911', pages: '180,000 كلمة • نص كامل', lang: 'en', subtitle: 'المرجع الأصلي الكامل لمعادلة MV=PT ونظرية التضخم وأسعار الفائدة الحقيقية.' },

    { id: 'guten-veblen', pillar: 'bilingual', kind: 'gutenberg', gutenId: 833, title: 'نظرية الطبقة المترفة وسلوك المستهلك (The Theory of the Leisure Class)', author: 'Thorstein Veblen (فيبلين)', year: '1899', pages: '125,000 كلمة • 14 فصلاً', lang: 'en', subtitle: 'المرجع المؤسس للاقتصاد السلوكي والإنفاق التفاخري وسلوك المستهلك.' },
    { id: 'guten-mackay-bubbles', pillar: 'bilingual', kind: 'gutenberg', gutenId: 24518, title: 'أوهام الجماهير وجنون الفقاعات المالية (Extraordinary Popular Delusions)', author: 'Charles Mackay (تشارلز ماكاي)', year: '1841', pages: '240,000 كلمة • نص كامل', lang: 'en', subtitle: 'أشهر كتاب تاريخي كامل في تشريح الفقاعات المالية وهستيريا الأسواق.' },
    { id: 'guten-moral-sentiments', pillar: 'bilingual', kind: 'gutenberg', gutenId: 67363, title: 'نظرية المشاعر الأخلاقية والسلوك الاقتصادي (Theory of Moral Sentiments)', author: 'Adam Smith (آدم سميث)', year: '1759', pages: '165,000 كلمة • نص كامل', lang: 'en', subtitle: 'الكتاب الثاني لآدم سميث في علم النفس الاقتصادي والدوافع السلوكية وراء القرارات.' }
  ];

  const ACADEMIC_DISCIPLINES = [
    { id: 'accounting', glossCats: ['أساسيات', 'قوائم مالية', 'تحليل مالي', 'مخزون', 'أصول', 'ملكية', 'مقاولات', 'ضرائب'], title: 'المحاسبة المالية والقوائم', short: 'محاسبة مالية', icon: '⚖️', color: '#C59B38', desc: 'كتب جامعية كاملة (Gutenberg + Wikibooks) وأبحاث محكّمة في القوائم الأربع والأصول والتدفقات', oaConcept: 'C121955636', oaQuery: 'financial accounting statements earnings quality cash flow', gutTopic: 'accounting', wikiAr: 'المحاسبة المالية القوائم المالية التدفقات النقدية' },
    { id: 'theory', glossCats: ['نظرية المحاسبة', 'معايير', 'أساسيات'], title: 'نظرية المحاسبة ومعايير IFRS', short: 'نظرية و IFRS', icon: '📘', color: '#8B5E14', desc: 'كتب كاملة في نظرية المحاسبة والإطار المفاهيمي ومعايير IFRS 9/13/15/16/18 و IAS', oaConcept: 'C121955636', oaQuery: 'accounting theory IFRS conceptual framework fair value IASB', gutTopic: 'accounting', wikiAr: 'المعايير الدولية لإعداد التقارير المالية نظرية المحاسبة' },
    { id: 'managerial', glossCats: ['محاسبة إدارية', 'تكاليف', 'اقتصاد وجدوى'], title: 'المحاسبة الإدارية والتكاليف', short: 'إدارية وتكاليف', icon: '📊', color: '#1B7F5C', desc: 'كتب التكاليف وجمود التكاليف والموازنات DBB و ABC', oaConcept: 'C121955636', oaQuery: 'management accounting cost stickiness budgeting activity based costing', gutTopic: 'cost accounting', wikiAr: 'المحاسبة الإدارية محاسبة التكاليف الموازنة نقطة التعادل' },
    { id: 'systems', glossCats: ['نظم محاسبية', 'إدارة الحسابات', 'تدقيق', 'حوكمة'], title: 'إدارة الحسابات والنظم ERP/AIS', short: 'نظم وحسابات', icon: '🏛️', color: '#1E6091', desc: 'شجرة الحسابات COA، نظم المعلومات المحاسبية AIS، أنظمة ERP، الإقفال، والرقابة الداخلية', oaConcept: 'C121955636', oaQuery: 'accounting information systems ERP internal control financial close', gutTopic: 'management', wikiAr: 'نظم المعلومات المحاسبية تخطيط موارد المؤسسة دليل الحسابات' },
    { id: 'markets', glossCats: ['أسواق مال', 'بورصة', 'سندات', 'تمويل إسلامي', 'تقييم', 'استثمار', 'ريادة', 'إدارة مخاطر', 'مالية'], title: 'الأسواق والتقييم والتمويل المؤسسي', short: 'أسواق وتقييم', icon: '📈', color: '#4A3B6B', desc: 'تقييم الشركات DCF و WACC والأسهم والسندات و CAPM', oaConcept: 'C10138342', oaQuery: 'corporate finance equity valuation DCF WACC CAPM bonds portfolio', gutTopic: 'finance', wikiAr: 'التمويل المؤسسي تقييم الأسهم السندات تكلفة رأس المال' },
    { id: 'macro', glossCats: ['اقتصاد', 'اقتصاد كلي', 'اقتصاد جزئي', 'تجارة دولية', 'اقتصاد وجدوى'], title: 'الاقتصاد الكلي والجزئي والسياسات', short: 'اقتصاد عام', icon: '🌍', color: '#1C4E80', desc: 'النصوص الكاملة لآدم سميث وريكاردو ومارشال وميل و Wikibooks (ملايين الكلمات الكاملة!)', oaConcept: 'C162324750', oaQuery: 'macroeconomics microeconomics inflation GDP fiscal policy market structure', gutTopic: 'economics', wikiAr: 'الاقتصاد الكلي الاقتصاد الجزئي التضخم الناتج المحلي الإجمالي' },
    { id: 'banking', glossCats: ['بنوك', 'بنوك مركزية', 'عملات', 'اقتصاد كلي'], title: 'النقود والبنوك والسياسة النقدية', short: 'نقود وبنوك', icon: '🏦', color: '#167B91', desc: 'الكتب الكاملة لباجهوت وجيفونز وفيشر في النقود والبنوك وأسعار الفائدة ومعايير بازل 3', oaConcept: 'C162324750', oaQuery: 'monetary economics banking theory interest rates exchange rates Basel III', gutTopic: 'banking', wikiAr: 'السياسة النقدية النظرية النقدية المصارف أسعار الفائدة' },
    { id: 'bilingual', glossCats: ['اقتصاد سلوكي', 'نظرية ألعاب', 'إدارة مخاطر', 'نظرية المحاسبة'], title: 'الاقتصاد السلوكي والأزمات المالية', short: 'سلوكي وأزمات', icon: '🧠', color: '#7A4424', desc: 'الكتب الكاملة لفيبلين وماكاي وسميث في السلوك الاقتصادي وتشريح الفقاعات والأزمات المالية', oaConcept: 'C162324750', oaQuery: 'behavioral economics prospect theory game theory Nash equilibrium financial crises', gutTopic: 'political economy', wikiAr: 'الاقتصاد السلوكي نظرية الألعاب الأزمات المالية' }
  ];

  const AR_TO_EN = [
    ['المحاسبة المالية', 'financial accounting'], ['المحاسبة الإدارية', 'management accounting'],
    ['محاسبة التكاليف', 'cost accounting'], ['جمود التكاليف', 'cost stickiness'],
    ['نظرية المحاسبة', 'accounting theory'], ['الإطار المفاهيمي', 'conceptual framework IASB'],
    ['القيمة العادلة', 'fair value IFRS 13'], ['المعايير الدولية', 'IFRS accounting standards'],
    ['القوائم المالية', 'financial statements'], ['التدفقات النقدية', 'cash flow statement'],
    ['الموازنات', 'budgeting'], ['نقطة التعادل', 'break-even CVP'],
    ['نظم المعلومات المحاسبية', 'accounting information systems'], ['تقييم الشركات', 'corporate valuation DCF'],
    ['تكلفة رأس المال', 'WACC cost of capital'], ['الأسواق المالية', 'financial markets'],
    ['السندات', 'bonds yield curve'], ['الاقتصاد الكلي', 'macroeconomics'],
    ['الاقتصاد الجزئي', 'microeconomics'], ['التضخم', 'inflation monetary theory'],
    ['البنوك', 'banking theory'], ['الاقتصاد السلوكي', 'behavioral economics'],
    ['ثروة الأمم', 'wealth of nations']
  ];

  function translateQueryToAcademicEn(q) {
    const s = String(q || '').trim();
    if (!/[\u0600-\u06FF]/.test(s)) return s;
    const hits = AR_TO_EN.filter(([ar]) => s.includes(ar)).map(([, en]) => en);
    return hits.length ? hits.join(' ') : 'accounting economics finance';
  }

  function isAcademicAllowed(title, subtitle = '') {
    const t = String(title || '').trim();
    if (t.length < 5) return false;
    if (window.GoldMegaEngines && !window.GoldMegaEngines.isCleanAcademic(t, subtitle)) return false;
    return !NOISE_RE.test(`${t} ${subtitle || ''}`);
  }

  function canonicalKey(item) {
    if (item.gutenId) return `guten:${item.gutenId}`;
    if (item.slug) return `openstax:${item.slug}`;
    if (item.doi) return 'doi:' + String(item.doi).toLowerCase().trim();
    const rawT = String(item.title || '').replace(/^(?:كتاب كامل|ملخص كتاب|كتاب مفتوح كامل)\s*[:\-—]?\s*/i, '');
    const norm = window.GoldCore.normalizeArabic(rawT).replace(/[^a-z0-9\u0600-\u06FF\s]/gi, '').replace(/\s+/g, ' ').trim();
    return 't:' + norm.slice(0, 56);
  }

  function dedupeItems(items) {
    const seen = new Set();
    const out = [];
    for (const it of (items || [])) {
      if (!it || !isAcademicAllowed(it.title, it.subtitle)) continue;
      const k = canonicalKey(it);
      if (!k || k === 't:' || seen.has(k)) continue;
      seen.add(k);
      out.push(it);
    }
    return out;
  }

  async function fetchTextSafe(url, timeoutMs = 14000) {
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetch(url, { signal: ctrl.signal });
      if (r.ok) return await r.text();
    } catch {} finally { clearTimeout(tm); }
    try {
      const cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp;
      if (cap && typeof cap.get === 'function') {
        const res = await cap.get({ url, connectTimeout: 10000, readTimeout: 14000 });
        if (res && res.status >= 200 && res.status < 300) return typeof res.data === 'string' ? res.data : JSON.stringify(res.data || '');
      }
    } catch {}
    return '';
  }

  async function fetchJsonSafe(url, timeoutMs = 12000) {
    const txt = await fetchTextSafe(url, timeoutMs);
    if (!txt) return null;
    try { return JSON.parse(txt); } catch { return null; }
  }

  function extractReadableMarkdownFromHtml(htmlStr, pageUrl) {
    const doc = new DOMParser().parseFromString(String(htmlStr || ''), 'text/html');
    const title = ((doc.querySelector('meta[property="og:title"]') && doc.querySelector('meta[property="og:title"]').getAttribute('content')) || (doc.querySelector('h1') && doc.querySelector('h1').textContent) || doc.title || '').trim();
    doc.querySelectorAll('script, style, noscript, iframe, svg, nav, header, footer, aside, form, button, .sidebar, .menu, .ads, .comments').forEach((el) => el.remove());
    const root = doc.querySelector('article, main, [role="main"], .os-text, .article-content, .entry-content') || doc.body;
    const lines = [], seen = new Set();
    root.querySelectorAll('h1, h2, h3, h4, p, li, blockquote').forEach((el) => {
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt.length < 22 || seen.has(txt.slice(0, 55))) return;
      seen.add(txt.slice(0, 55));
      const tag = el.tagName.toLowerCase();
      if (tag === 'h1' || tag === 'h2') lines.push(`\n## ${txt}`);
      else if (tag === 'h3' || tag === 'h4') lines.push(`\n### ${txt}`);
      else if (tag === 'li') lines.push(`- ${txt}`);
      else if (tag === 'blockquote') lines.push(`> ${txt}`);
      else lines.push(txt);
    });
    return { title: title || (pageUrl ? new URL(pageUrl).hostname : 'مرجع'), body: window.GoldCore.cleanImportedText(lines.join('\n\n')) };
  }

  function splitGutenbergFullTextToChapters(rawText, bookTitle) {
    let text = String(rawText || '').replace(/\r/g, '');
    const startM = text.match(/\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\n/i);
    if (startM) text = text.slice(startM.index + startM[0].length);
    const endM = text.match(/\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK/i);
    if (endM) text = text.slice(0, endM.index);
    text = text.trim();

    const paras = text.split(/\n\s*\n+/).map((p) => p.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim()).filter((p) => p.length > 20);
    const chapters = [];
    let buf = [], bufLen = 0, curTitle = 'الفصل 1 — المقدمة والأساس';

    for (const p of paras) {
      const isChapHead = /^(?:BOOK|CHAPTER|PART|SECTION)\s+[IVXLC0-9]+/i.test(p) && p.length < 140;
      if ((isChapHead && bufLen > 2500) || bufLen > 12000) {
        chapters.push({ num: chapters.length + 1, title: curTitle, body: buf.join('\n\n') });
        buf = []; bufLen = 0;
        curTitle = isChapHead ? `الفصل ${chapters.length + 1}: ${p.slice(0, 72)}` : `الفصل ${chapters.length + 1} — متابعة ${bookTitle.slice(0, 28)}`;
        if (isChapHead) { buf.push(`## ${p}`); continue; }
      }
      if (isChapHead && buf.length === 0) curTitle = `الفصل ${chapters.length + 1}: ${p.slice(0, 72)}`;
      buf.push(isChapHead ? `## ${p}` : p);
      bufLen += p.length;
    }
    if (buf.length) chapters.push({ num: chapters.length + 1, title: curTitle, body: buf.join('\n\n') });
    return chapters.slice(0, 60);
  }

  async function loadGutenbergFullChapters(gutenId, bookTitle) {
    const cacheKey = `guten_full_v61::${gutenId}`;
    const cached = await window.GoldCore.get(window.GoldCore.STORES.AI_CACHE, cacheKey).catch(() => null);
    if (cached && Array.isArray(cached.chapters) && cached.chapters.length) return cached.chapters;

    const urls = [
      `https://www.gutenberg.org/cache/epub/${gutenId}/pg${gutenId}.txt`,
      `https://www.gutenberg.org/files/${gutenId}/${gutenId}-0.txt`,
      `https://www.gutenberg.org/files/${gutenId}/${gutenId}.txt`
    ];
    let raw = '';
    for (const u of urls) {
      raw = await fetchTextSafe(u, 18000);
      if (raw && raw.length > 4000) break;
    }
    if (!raw || raw.length < 2000) throw new Error('تعذر تنزيل النص الكامل من Project Gutenberg — تحقق من الإنترنت.');
    const chapters = splitGutenbergFullTextToChapters(raw, bookTitle);
    await window.GoldCore.put(window.GoldCore.STORES.AI_CACHE, { key: cacheKey, chapters, updatedAt: Date.now() }).catch(() => {});
    return chapters;
  }

  async function loadWikibookChapters(book) {
    const lang = book.wbLang || 'en';
    const url = `https://${lang}.wikibooks.org/w/api.php?action=query&list=allpages&apprefix=${encodeURIComponent(book.wbBook + '/')}&aplimit=25&format=json&origin=*`;
    const d = await fetchJsonSafe(url);
    const pages = (d && d.query && d.query.allpages) || [];
    return pages.map((p, idx) => ({
      num: idx + 1,
      title: `الفصل ${idx + 1}: ${String(p.title || '').replace(book.wbBook + '/', '')}`,
      pageid: p.pageid,
      wbLang: lang
    }));
  }

  async function loadWikibookChapterBody(ch) {
    const url = `https://${ch.wbLang || 'en'}.wikibooks.org/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=wiki&pageids=${ch.pageid}&format=json&origin=*`;
    const d = await fetchJsonSafe(url);
    const p = d && d.query && d.query.pages && d.query.pages[String(ch.pageid)];
    if (!p || !p.extract || p.extract.length < 250) throw new Error('الفصل غير متاح نصياً.');
    return window.GoldCore.cleanImportedText(p.extract.replace(/^===\s*(.+?)\s*===$/gm, '### $1').replace(/^==\s*(.+?)\s*==$/gm, '## $1'));
  }

  async function searchGutenbergLiveBooks(query, page = 1) {
    const enQ = translateQueryToAcademicEn(query);
    const d = await fetchJsonSafe(`https://gutendex.com/books/?search=${encodeURIComponent(enQ)}&page=${page}`);
    const list = (d && Array.isArray(d.results)) ? d.results : [];
    return list.map((b) => {
      const subjects = (b.subjects || []).join(' ');
      if (/fiction|poetry|drama|juvenile|stories|fairy/i.test(subjects)) return null;
      const authors = (b.authors || []).map((a) => a.name).join('، ');
      return {
        id: `guten-${b.id}`,
        kind: 'gutenberg',
        gutenId: b.id,
        isBookCard: true,
        isFullBook: true,
        title: `كتاب كامل: ${b.title}`,
        author: authors || 'مؤلف كلاسيكي',
        pages: `نص كامل • ${b.download_count || 0} تحميل`,
        subtitle: `كتاب كامل قابل للقراءة فصلاً بفصل من Project Gutenberg — ${subjects.slice(0, 120)}`,
        sourceLabel: 'Project Gutenberg (نص كامل)',
        accessBadge: '📖 كتاب كامل (فصول)',
        accessType: 'open_full',
        lang: (b.languages && b.languages[0] === 'ar') ? 'ar' : 'en',
        url: `https://www.gutenberg.org/ebooks/${b.id}`
      };
    }).filter(Boolean);
  }

  async function fetchWikipediaLongArticles(query, page = 1, limit = 10) {
    const offset = Math.max(0, (page - 1) * limit);
    const url = `https://ar.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=${limit}&sroffset=${offset}&format=json&origin=*`;
    const d = await fetchJsonSafe(url);
    const hits = (d && d.query && d.query.search) || [];
    return hits.filter((h) => Number(h.wordcount || 0) >= 800).map((h) => ({
      id: `wiki-ar-${h.pageid}`,
      kind: 'paper',
      pageid: h.pageid,
      lang: 'ar',
      title: h.title,
      author: 'موسوعة علمية مفتوحة',
      subtitle: `${String(h.snippet || '').replace(/<[^>]+>/g, '').trim()} (${h.wordcount} كلمة كاملة)`,
      sourceLabel: `مقال عربي طويل • ${h.wordcount} كلمة`,
      accessBadge: '🟢 نص عربي كامل',
      accessType: 'open_full',
      url: `https://ar.wikipedia.org/?curid=${h.pageid}`,
      body: ''
    }));
  }

  async function fetchWikipediaFullText(pageid, lang = 'ar') {
    const url = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts|info&inprop=url&explaintext=1&exsectionformat=wiki&pageids=${encodeURIComponent(pageid)}&format=json&origin=*`;
    const d = await fetchJsonSafe(url);
    const p = d && d.query && d.query.pages && d.query.pages[String(pageid)];
    if (!p || !p.extract || p.extract.length < 1000) throw new Error('المقال قصير جداً أو غير متاح.');
    let raw = String(p.extract).replace(/\r/g, '');
    for (const cut of ['\n== مراجع ==', '\n== المراجع ==', '\n== انظر أيضاً ==', '\n== وصلات خارجية ==', '\n== References ==', '\n== External links ==']) {
      const i = raw.indexOf(cut); if (i > 600) { raw = raw.slice(0, i); break; }
    }
    const md = window.GoldCore.cleanImportedText(raw.replace(/^====\s*(.+?)\s*====$/gm, '### $1').replace(/^===\s*(.+?)\s*===$/gm, '### $1').replace(/^==\s*(.+?)\s*==$/gm, '## $1'));
    return { id: `wiki-${lang}-${pageid}`, title: p.title, author: 'موسوعة علمية', source: 'نص كامل', lang, url: p.fullurl || '', body: md };
  }

  function decodeOpenAlexAbstract(invIdx) {
    if (!invIdx || typeof invIdx !== 'object') return '';
    const words = [];
    for (const [w, positions] of Object.entries(invIdx)) {
      if (Array.isArray(positions)) { for (const p of positions) words[p] = w; }
    }
    return words.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  }

  async function fetchOpenAlexOpenPapers(conceptId, query, page = 1, limit = 14) {
    const filter = conceptId ? `concepts.id:${conceptId},type:article,is_oa:true,has_abstract:true` : `type:article,is_oa:true,has_abstract:true`;
    const d = await fetchJsonSafe(`https://api.openalex.org/works?search=${encodeURIComponent(query)}&filter=${encodeURIComponent(filter)}&sort=cited_by_count:desc&per-page=${limit}&page=${page}`);
    const res = (d && Array.isArray(d.results)) ? d.results : [];
    return res.map((w) => {
      const abs = decodeOpenAlexAbstract(w.abstract_inverted_index);
      if (abs.length < 300) return null;
      const authors = (w.authorships || []).slice(0, 3).map((a) => a.author && a.author.display_name).filter(Boolean).join('، ');
      const journal = (w.primary_location && w.primary_location.source && w.primary_location.source.display_name) || 'مجلة علمية محكّمة';
      const doi = w.doi ? String(w.doi).replace(/^https?:\/\/doi\.org\//i, '') : '';
      const oaUrl = (w.open_access && w.open_access.oa_url) || (w.primary_location && w.primary_location.landing_page_url) || '';
      return {
        id: `oa-${String(w.id || Date.now()).split('/').pop()}`,
        kind: 'paper',
        title: w.display_name || '',
        author: authors || 'باحثون',
        year: w.publication_year ? String(w.publication_year) : '',
        journal, doi,
        subtitle: abs.slice(0, 230),
        sourceLabel: `${journal} • ${w.cited_by_count || 0} استشهاد`,
        accessBadge: '🔬 ورقة محكّمة مفتوحة',
        accessType: 'open_full',
        lang: w.language === 'ar' ? 'ar' : 'en',
        url: oaUrl,
        fullTextUrl: oaUrl,
        body: `## ورقة بحثية محكّمة مفتوحة (${journal})\n- **المؤلفون:** ${authors || '—'}\n- **السنة:** ${w.publication_year || '—'} • **الاستشهادات العلمية:** ${w.cited_by_count || 0}\n${doi ? `- **DOI:** ${doi}\n` : ''}\n## الملخص العلمي الموسّع (Abstract)\n${abs}\n\n> [!rule] لقراءة الدراسة معمّقة بالعربية\n> افتح تبويب **«🤖 التحليل العلمي AI»** بالأعلى واضغط **«🎓 شرح عميق (ماجستير)»** أو **«📝 تلخيص هيكلي ومنهجية»**.`
      };
    }).filter(Boolean);
  }


  const MEM_CACHE = new Map();
  const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

  async function getCachedQuery(key) {
    const now = Date.now();
    const mem = MEM_CACHE.get(key);
    if (mem && (now - mem.ts) < CACHE_TTL_MS) return mem.items;
    try {
      const rec = await window.GoldCore.get(window.GoldCore.STORES.SEARCH_CACHE, key);
      if (rec && Array.isArray(rec.items) && (now - (rec.ts || 0)) < CACHE_TTL_MS) {
        MEM_CACHE.set(key, { ts: rec.ts, items: rec.items });
        return rec.items;
      }
    } catch {}
    return null;
  }

  async function setCachedQuery(key, items) {
    const ts = Date.now();
    MEM_CACHE.set(key, { ts, items });
    try { await window.GoldCore.put(window.GoldCore.STORES.SEARCH_CACHE, { key, ts, items }); } catch {}
  }

  function clearMemoryCache() { MEM_CACHE.clear(); }

  async function loadSectionFullBooks(disciplineId, page = 1, forceRefresh = false) {
    const disc = ACADEMIC_DISCIPLINES.find((d) => d.id === disciplineId) || ACADEMIC_DISCIPLINES[0];
    const cacheKey = `v64_books::${disc.id}::p${page}`;
    if (!forceRefresh) {
      const hit = await getCachedQuery(cacheKey);
      if (hit && hit.length) return hit.map((x) => ({ ...x, _fromCache: true }));
    }
    const curated = page === 1
      ? CURATED_FULL_BOOKS.filter((b) => b.pillar === disc.id).map((b) => ({
          ...b, isBookCard: true, isFullBook: true,
          sourceLabel: b.kind === 'wikibook' ? 'Wikibooks (فصول كاملة)' : 'Project Gutenberg (نص كامل)',
          accessBadge: `📖 كتاب كامل • ${b.pages}`, accessType: 'open_full'
        }))
      : [];
    const liveGut = await searchGutenbergLiveBooks(disc.gutTopic, page).catch(() => []);
    const nowIso = new Date().toISOString().slice(0, 10);
    const result = dedupeItems([...curated, ...liveGut]).map((b) => ({ ...b, pillar: disc.id, category: disc.title, retrievedAt: b.retrievedAt || nowIso, _fromCache: false }));
    if (result.length) await setCachedQuery(cacheKey, result);
    return result;
  }

  async function loadSectionPapers(disciplineId, page = 1, forceRefresh = false) {
    const disc = ACADEMIC_DISCIPLINES.find((d) => d.id === disciplineId) || ACADEMIC_DISCIPLINES[0];
    const cacheKey = `v64_papers::${disc.id}::p${page}`;
    if (!forceRefresh) {
      const hit = await getCachedQuery(cacheKey);
      if (hit && hit.length) return hit.map((x) => ({ ...x, _fromCache: true }));
    }
    const [wikiAr, oa] = await Promise.all([
      fetchWikipediaLongArticles(disc.wikiAr, page, 10).catch(() => []),
      fetchOpenAlexOpenPapers(disc.oaConcept, disc.oaQuery, page, 14).catch(() => [])
    ]);
    const nowIso = new Date().toISOString().slice(0, 10);
    const result = dedupeItems([...wikiAr, ...oa]).map((it) => ({ ...it, pillar: disc.id, category: disc.title, retrievedAt: it.retrievedAt || nowIso, _fromCache: false }));
    if (result.length) await setCachedQuery(cacheKey, result);
    return result;
  }


  async function fetchJsonWithEvidence(providerId, url, timeoutMs = 11000, maxRetries = 1) {
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    let lastStatus = 0, lastErr = '';
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        let status = 0, txt = '';
        try {
          const r = await fetch(url, { signal: ctrl.signal });
          status = r.status;
          if (r.ok) txt = await r.text();
          else lastErr = `HTTP ${r.status}`;
        } catch (fe) {
          const cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp;
          if (cap && typeof cap.get === 'function') {
            const res = await cap.get({ url, connectTimeout: Math.min(9000, timeoutMs), readTimeout: timeoutMs });
            status = Number(res && res.status) || 0;
            if (status >= 200 && status < 300) txt = typeof res.data === 'string' ? res.data : JSON.stringify(res.data || '');
            else lastErr = `HTTP ${status}`;
          } else {
            lastErr = (fe && fe.name === 'AbortError') ? 'انتهت مهلة المزود (Timeout)' : String(fe && fe.message || 'خطأ شبكة');
          }
        } finally { clearTimeout(tm); }

        lastStatus = status;
        const ms = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0;
        if (status >= 200 && status < 300 && txt) {
          try {
            const parsed = JSON.parse(txt);
            if (window.GoldProtocol) window.GoldProtocol.recordProviderTelemetry(providerId, { ok: true, httpStatus: status, latencyMs: ms });
            return { ok: true, status, latencyMs: Math.round(ms), data: parsed };
          } catch { lastErr = 'استجابة JSON غير صالحة'; }
        }
        if (status === 429) {
          if (window.GoldProtocol) window.GoldProtocol.recordProviderTelemetry(providerId, { ok: false, httpStatus: 429, latencyMs: ms, error: 'Rate limit (429)' });
          return { ok: false, status: 429, latencyMs: Math.round(ms), data: null, error: 'حد الطلبات المؤقت (429)' };
        }
        if (attempt < maxRetries) await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
      } catch (e) {
        clearTimeout(tm);
        lastErr = String(e && e.message || e);
      }
    }
    const finalMs = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0;
    if (window.GoldProtocol) window.GoldProtocol.recordProviderTelemetry(providerId, { ok: false, httpStatus: lastStatus, latencyMs: finalMs, error: lastErr });
    return { ok: false, status: lastStatus, latencyMs: Math.round(finalMs), data: null, error: lastErr };
  }

  function mapOpenAlexWork(w) {
    const abs = decodeOpenAlexAbstract(w.abstract_inverted_index);
    const authors = (w.authorships || []).slice(0, 4).map((a) => a.author && a.author.display_name).filter(Boolean).join('، ');
    const src = (w.primary_location && w.primary_location.source) || {};
    const journal = src.display_name || '';
    const publisher = src.host_organization_name || '';
    const doi = w.doi ? String(w.doi).replace(/^https?:\/\/doi\.org\//i, '') : '';
    const isOa = Boolean(w.open_access && w.open_access.is_oa);
    const oaUrl = (w.open_access && w.open_access.oa_url) || (w.primary_location && w.primary_location.landing_page_url) || (doi ? `https://doi.org/${doi}` : '');
    const oaId = String(w.id || '').split('/').pop();
    const isBook = w.type === 'book' || w.type === 'monograph' || w.type === 'book-chapter';
    return window.GoldProtocol.createProvenancedRecord({
      id: `oa-${oaId || Date.now()}`,
      openAlexId: oaId,
      kind: isBook ? 'book' : 'paper',
      isBookCard: isBook,
      title: w.display_name || '',
      author: authors,
      year: w.publication_year ? String(w.publication_year) : '',
      journal,
      publisher: publisher || journal,
      doi,
      citedByCount: Number(w.cited_by_count) || 0,
      peerReviewed: !isBook && Boolean(journal),
      isOpenAccess: isOa,
      license: (w.primary_location && w.primary_location.license) || '',
      referencedWorks: Array.isArray(w.referenced_works) ? w.referenced_works.slice(0, 20) : [],
      citedByApiUrl: w.cited_by_api_url || '',
      relatedWorks: Array.isArray(w.related_works) ? w.related_works.slice(0, 12) : [],
      abstract: abs,
      subtitle: abs ? abs.slice(0, 230) : `${journal || publisher || 'OpenAlex'} (${w.publication_year || '—'})`,
      sourceLabel: `OpenAlex${journal ? ` • ${journal}` : ''}`,
      accessType: isOa ? 'open_full' : 'metadata',
      lang: w.language || '',
      url: oaUrl,
      fullTextUrl: isOa ? oaUrl : '',
      body: abs ? `## ${isBook ? 'كتاب أكاديمي' : 'ورقة بحثية'} (${journal || publisher || 'OpenAlex'})\n- **المؤلفون:** ${authors || 'غير محدد'}\n- **السنة:** ${w.publication_year || '—'} • **الاستشهادات:** ${w.cited_by_count || 0}\n${doi ? `- **DOI:** ${doi}\n` : ''}\n## الملخص العلمي (Abstract)\n${abs}` : ''
    }, 'openalex', 'OpenAlex');
  }

  async function fetchOpenAlexPrecision(query, opts = {}) {
    const arabicOnly = Boolean(opts.arabicOnly);
    const conceptId = opts.conceptId || '';
    const page = Number(opts.page) || 1;
    const limit = Number(opts.limit) || 15;
    const timeoutMs = Number(opts.timeoutMs) || 11000;
    const filters = [];
    if (conceptId) filters.push(`concepts.id:${conceptId}`);
    if (arabicOnly) filters.push('language:ar');
    if (opts.workType === 'books') filters.push('type:book|monograph');
    else if (opts.workType === 'papers') filters.push('type:article');
    const fParam = filters.length ? `&filter=${encodeURIComponent(filters.join(','))}` : '';
    const url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}${fParam}&per-page=${limit}&page=${page}`;
    const r = await fetchJsonWithEvidence('openalex', url, timeoutMs, 1);
    const list = (r.ok && r.data && Array.isArray(r.data.results)) ? r.data.results : [];
    return list.filter((w) => w && w.display_name && isAcademicAllowed(w.display_name)).map(mapOpenAlexWork);
  }

  async function fetchDoajPrecision(query, page = 1, limit = 12, timeoutMs = 11000) {
    const url = `https://doaj.org/api/search/articles/${encodeURIComponent(query)}?page=${page}&pageSize=${limit}`;
    const r = await fetchJsonWithEvidence('doaj', url, timeoutMs, 1);
    const list = (r.ok && r.data && Array.isArray(r.data.results)) ? r.data.results : [];
    return list.map((item) => {
      const b = item.bibjson || {};
      const abs = String(b.abstract || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const authors = (b.author || []).slice(0, 4).map((a) => a.name).filter(Boolean).join('، ');
      const doiObj = (b.identifier || []).find((x) => x.type === 'doi');
      const linkObj = (b.link || []).find((x) => x.type === 'fulltext') || (b.link || [])[0];
      const journal = (b.journal && b.journal.title) || '';
      const publisher = (b.journal && b.journal.publisher) || '';
      const langCode = (b.journal && Array.isArray(b.journal.language) && b.journal.language[0]) ? String(b.journal.language[0]).toLowerCase() : '';
      if (!b.title || !isAcademicAllowed(b.title, abs)) return null;
      return window.GoldProtocol.createProvenancedRecord({
        id: `doaj-${item.id}`,
        kind: 'paper',
        title: b.title,
        author: authors,
        year: b.year ? String(b.year) : '',
        journal,
        publisher: publisher || journal,
        doi: doiObj ? doiObj.id : '',
        peerReviewed: true,
        isOpenAccess: true,
        abstract: abs,
        subtitle: abs.slice(0, 230) || `${journal} (${b.year || '—'})`,
        sourceLabel: `DOAJ • ${journal || 'مجلة مفتوحة'}`,
        accessType: 'open_full',
        lang: langCode,
        url: linkObj ? linkObj.url : '',
        fullTextUrl: linkObj ? linkObj.url : '',
        body: abs ? `## بحث محكّم مفتوح الوصول (DOAJ)\n- **المجلة:** ${journal || '—'}\n- **المؤلفون:** ${authors || '—'} (${b.year || '—'})\n${doiObj ? `- **DOI:** ${doiObj.id}\n` : ''}\n## الملخص العلمي\n${abs}` : ''
      }, 'doaj', 'DOAJ');
    }).filter(Boolean);
  }

  async function fetchCrossrefPrecision(query, page = 1, limit = 12, timeoutMs = 11000) {
    const offset = Math.max(0, (page - 1) * limit);
    const url = `https://api.crossref.org/works?query=${encodeURIComponent(query)}&rows=${limit}&offset=${offset}`;
    const r = await fetchJsonWithEvidence('crossref', url, timeoutMs, 1);
    const list = (r.ok && r.data && r.data.message && Array.isArray(r.data.message.items)) ? r.data.message.items : [];
    return list.map((w) => {
      const title = Array.isArray(w.title) ? w.title[0] : (w.title || '');
      const abs = String(w.abstract || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (!title || !isAcademicAllowed(title, abs)) return null;
      const authors = (w.author || []).slice(0, 4).map((a) => `${a.given || ''} ${a.family || ''}`.trim()).filter(Boolean).join('، ');
      const yr = (w.issued && w.issued['date-parts'] && w.issued['date-parts'][0] && w.issued['date-parts'][0][0]) ? String(w.issued['date-parts'][0][0]) : '';
      const journal = Array.isArray(w['container-title']) ? w['container-title'][0] : '';
      const refDois = (w.reference || []).map((rf) => rf.DOI).filter(Boolean).slice(0, 15);
      const isBook = /book|monograph/i.test(String(w.type || ''));
      return window.GoldProtocol.createProvenancedRecord({
        id: `cr-${String(w.DOI || Date.now()).replace(/[^a-z0-9]/gi, '_')}`,
        kind: isBook ? 'book' : 'paper',
        isBookCard: isBook,
        title,
        author: authors,
        year: yr,
        journal,
        publisher: w.publisher || journal,
        doi: w.DOI || '',
        citedByCount: Number(w['is-referenced-by-count']) || 0,
        peerReviewed: !isBook && Boolean(journal),
        crossrefRefDois: refDois,
        abstract: abs,
        subtitle: abs.slice(0, 220) || `${w.publisher || journal || 'Crossref'} (${yr || '—'})`,
        sourceLabel: `Crossref • ${w.publisher || journal || 'DOI'}`,
        accessType: 'metadata',
        lang: w.language || '',
        url: w.URL || (w.DOI ? `https://doi.org/${w.DOI}` : ''),
        fullTextUrl: '',
        body: abs ? `## سجل ببليوغرافي موثّق (Crossref)\n- **المؤلفون:** ${authors || '—'}\n- **الناشر / الدورية:** ${w.publisher || journal || '—'} (${yr || '—'})\n- **DOI:** ${w.DOI || '—'}\n\n## الملخص\n${abs}` : ''
      }, 'crossref', 'Crossref');
    }).filter(Boolean);
  }

  async function fetchOpenLibraryPrecision(query, page = 1, limit = 10, timeoutMs = 11000) {
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&page=${page}&limit=${limit}`;
    const r = await fetchJsonWithEvidence('openlibrary', url, timeoutMs, 1);
    const docs = (r.ok && r.data && Array.isArray(r.data.docs)) ? r.data.docs : [];
    return docs.map((d) => {
      if (!d.title || !isAcademicAllowed(d.title)) return null;
      const authors = Array.isArray(d.author_name) ? d.author_name.slice(0, 3).join('، ') : '';
      const pub = Array.isArray(d.publisher) ? d.publisher[0] : '';
      const isbn = Array.isArray(d.isbn) ? d.isbn[0] : '';
      const langArr = Array.isArray(d.language) ? d.language : [];
      const metaLang = langArr.includes('ara') ? 'ar' : (langArr[0] || '');
      const edCnt = Number(d.edition_count) || 1;
      const olUrl = d.key ? `https://openlibrary.org${d.key}` : '';
      return window.GoldProtocol.createProvenancedRecord({
        id: `ol-${String(d.key || Date.now()).replace(/[^a-z0-9]/gi, '_')}`,
        kind: 'book',
        isBookCard: true,
        title: d.title,
        author: authors,
        year: d.first_publish_year ? String(d.first_publish_year) : '',
        publisher: pub,
        isbn,
        subtitle: `${authors ? authors + ' • ' : ''}${pub || 'Open Library'} • ${edCnt} طبعة مسجّلة`,
        sourceLabel: `Open Library (${edCnt} طبعة)`,
        accessType: d.has_fulltext ? 'preview' : 'metadata',
        lang: metaLang,
        url: olUrl,
        fullTextUrl: '',
        body: ''
      }, 'openlibrary', 'Open Library');
    }).filter(Boolean);
  }

  async function probeProvider(providerId) {
    const def = window.GoldProtocol.PROVIDER_DEFINITIONS.find((p) => p.id === providerId);
    if (!def) return null;
    await fetchJsonWithEvidence(def.id, def.probeUrl, 8500, 0);
    return window.GoldProtocol.loadProviderEvidence().find((p) => p.id === def.id);
  }

  async function probeAllProviders(onEach = () => {}) {
    const defs = window.GoldProtocol.PROVIDER_DEFINITIONS;
    const out = [];
    for (const def of defs) {
      const res = await probeProvider(def.id);
      out.push(res);
      onEach(res);
    }
    return out;
  }

  async function discoverCitationReferences(record) {
    const discovered = [];
    const relations = { citedByRecord: [], citingRecord: [], related: [] };

    if (Array.isArray(record.referencedWorks) && record.referencedWorks.length) {
      const ids = record.referencedWorks.slice(0, 12).map((u) => String(u).split('/').pop()).filter(Boolean).join('|');
      if (ids) {
        const r = await fetchJsonWithEvidence('openalex', `https://api.openalex.org/works?filter=openalex:${encodeURIComponent(ids)}&per-page=12`, 10000, 0);
        if (r.ok && r.data && Array.isArray(r.data.results)) {
          r.data.results.forEach((w) => {
            const rec = mapOpenAlexWork(w);
            rec.citationRelation = 'مرجع استشهد به هذا العمل (Cited Reference)';
            relations.citedByRecord.push(rec);
            discovered.push(rec);
          });
        }
      }
    }

    if (record.citedByApiUrl) {
      const r = await fetchJsonWithEvidence('openalex', `${record.citedByApiUrl}&per-page=10`, 10000, 0);
      if (r.ok && r.data && Array.isArray(r.data.results)) {
        r.data.results.forEach((w) => {
          const rec = mapOpenAlexWork(w);
          rec.citationRelation = 'دراسة أحدث استشهدت بهذا العمل (Citing Work)';
          relations.citingRecord.push(rec);
          discovered.push(rec);
        });
      }
    }

    if (!discovered.length && record.doi) {
      const r = await fetchJsonWithEvidence('crossref', `https://api.crossref.org/works/${encodeURIComponent(record.doi)}`, 10000, 0);
      const refs = (r.ok && r.data && r.data.message && Array.isArray(r.data.message.reference)) ? r.data.message.reference : [];
      const refDois = refs.map((x) => x.DOI).filter(Boolean).slice(0, 6);
      for (const rd of refDois) {
        const sub = await fetchJsonWithEvidence('crossref', `https://api.crossref.org/works/${encodeURIComponent(rd)}`, 8000, 0);
        if (sub.ok && sub.data && sub.data.message) {
          const w = sub.data.message;
          const title = Array.isArray(w.title) ? w.title[0] : (w.title || '');
          if (!title) continue;
          const authors = (w.author || []).slice(0, 3).map((a) => `${a.given || ''} ${a.family || ''}`.trim()).filter(Boolean).join('، ');
          const yr = (w.issued && w.issued['date-parts'] && w.issued['date-parts'][0] && w.issued['date-parts'][0][0]) ? String(w.issued['date-parts'][0][0]) : '';
          const rec = window.GoldProtocol.createProvenancedRecord({
            id: `cr-ref-${rd.replace(/[^a-z0-9]/gi, '_')}`,
            kind: 'paper', title, author: authors, year: yr,
            publisher: w.publisher || '', doi: rd,
            citationRelation: 'مرجع موثّق عبر Crossref DOI (Cited Reference)',
            url: `https://doi.org/${rd}`, accessType: 'metadata'
          }, 'crossref', 'Crossref');
          relations.citedByRecord.push(rec);
          discovered.push(rec);
        }
      }
    }

    const cons = window.GoldProtocol.consolidateRecords(discovered);
    return { items: cons.records, relations, totalDiscovered: cons.records.length };
  }

  let activeSearchCtrl = { status: 'idle', paused: false, cancelled: false };

  function controlPrecisionSearch(cmd) {
    if (cmd === 'pause') activeSearchCtrl.paused = true;
    else if (cmd === 'resume') activeSearchCtrl.paused = false;
    else if (cmd === 'cancel') { activeSearchCtrl.cancelled = true; activeSearchCtrl.paused = false; }
    return { ...activeSearchCtrl };
  }

  async function executePrecisionSearch(rawQuery, opts = {}) {
    const kind = opts.kind || 'all';
    const strictArabicOnly = Boolean(opts.strictArabicOnly);
    const budget = opts.budget || {};
    const localCorpus = opts.localCorpus || [];
    const resumeFrom = opts.resumeFrom || null;
    const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : () => {};
    const onPartial = typeof opts.onPartial === 'function' ? opts.onPartial : () => {};

    const qClean = String(rawQuery || '').trim();
    if (!qClean) return { results: [], excludedByArabicGate: [], meta: { durationMs: 0, providersQueried: 0, mergedDuplicates: 0, preservedEditions: 0 } };

    const B = { ...window.GoldProtocol.DEFAULT_BUDGET, ...budget };
    const qInfo = window.GoldProtocol.analyzeQuery(qClean);
    const startMs = Date.now();
    activeSearchCtrl = { status: 'running', paused: false, cancelled: false };

    let collected = resumeFrom && Array.isArray(resumeFrom.collected) ? [...resumeFrom.collected] : [];
    const completedTasks = new Set(resumeFrom && Array.isArray(resumeFrom.completedTasks) ? resumeFrom.completedTasks : []);

    if (!completedTasks.has('local_corpus')) {
      const localRecs = localCorpus.map((a) => window.GoldProtocol.createProvenancedRecord({ ...a, _builtIn: true, _isLocal: true }, 'local_corpus', 'مكتبتك المحلية'));
      collected = collected.concat(localRecs);
      completedTasks.add('local_corpus');
      const locCons = window.GoldProtocol.consolidateRecords(collected);
      const locRanked = window.GoldProtocol.evaluateAndRank(locCons.records, qClean, { strictArabicOnly, kind });
      if (locRanked.results.length) onPartial({ ...locRanked, consolidatedStats: locCons, doneTasks: 1, totalTasks: 6 });
    }

    const enabledEngines = Array.isArray(opts.enabledEngines) && opts.enabledEngines.length ? new Set(opts.enabledEngines) : null;
    const isEngOn = (id) => !enabledEngines || enabledEngines.has(id);
    const wantLang = opts.lang || (qInfo.hasArabic ? 'ar' : 'all');
    const noShortAbstracts = Boolean(opts.noShortAbstracts);
    const excludeNarrowStudies = Boolean(opts.excludeNarrowStudies);
    const domainStrict = opts.domainStrict !== false;
    const sortBy = opts.sortBy || 'relevance';

    const tasks = [];
    const hasInternet = typeof navigator === 'undefined' || navigator.onLine !== false;
    const maxPages = Math.min(3, Math.max(1, Number(B.maxPagesPerQuery) || 2));
    const activeProviders = [];
    const addTask = (key, pId, fn) => {
      if (!activeProviders.includes(pId)) activeProviders.push(pId);
      tasks.push({ key, pId, fn });
    };

    if (hasInternet) {
      const mega = window.GoldMegaEngines;
      for (let pg = 1; pg <= maxPages; pg++) {
        if (mega && isEngOn('internet_archive') && (kind === 'all' || kind === 'books' || kind === 'pdf')) {
          addTask(`ia:ar:p${pg}`, 'internet_archive', () => mega.searchInternetArchive(qInfo.original, { page: pg, limit: 24, lang: wantLang, timeoutMs: B.providerTimeoutMs }));
          if (qInfo.englishQuery && !strictArabicOnly && pg === 1) {
            addTask(`ia:en:p${pg}`, 'internet_archive', () => mega.searchInternetArchive(qInfo.englishQuery, { page: 1, limit: 20, lang: 'en', timeoutMs: B.providerTimeoutMs }));
          }
        }
        if (mega && isEngOn('doab') && (kind === 'all' || kind === 'books' || kind === 'pdf') && !strictArabicOnly) {
          addTask(`doab:p${pg}`, 'doab', () => mega.searchDoabBooks(qInfo.englishQuery || qInfo.original, { page: pg, limit: 16, timeoutMs: B.providerTimeoutMs }));
        }
        if (mega && isEngOn('worldbank')) {
          addTask(`wb:p${pg}`, 'worldbank', () => mega.searchWorldBankDocs(qInfo.original, { page: pg, limit: 18, lang: strictArabicOnly ? 'ar' : wantLang, timeoutMs: B.providerTimeoutMs }));
        }
        if (isEngOn('openalex')) {
          if (qInfo.hasArabic) addTask(`openalex:ar:p${pg}`, 'openalex', () => fetchOpenAlexPrecision(qInfo.original, { arabicOnly: strictArabicOnly, workType: kind === 'pdf' ? 'all' : kind, page: pg, limit: 18, timeoutMs: B.providerTimeoutMs }));
          if (qInfo.englishQuery && !strictArabicOnly) {
            addTask(`openalex:en:p${pg}`, 'openalex', () => fetchOpenAlexPrecision(qInfo.englishQuery, { arabicOnly: false, workType: kind === 'pdf' ? 'all' : kind, conceptId: 'C121955636|C162324750|C10138342', page: pg, limit: 16, timeoutMs: B.providerTimeoutMs }));
          }
        }
        if (isEngOn('doaj') && (kind === 'all' || kind === 'papers' || kind === 'pdf')) {
          addTask(`doaj:p${pg}`, 'doaj', () => fetchDoajPrecision(strictArabicOnly ? qInfo.original : (qInfo.englishQuery || qInfo.original), pg, 15, B.providerTimeoutMs));
        }
        if (isEngOn('crossref') && !noShortAbstracts) {
          addTask(`crossref:p${pg}`, 'crossref', () => fetchCrossrefPrecision(strictArabicOnly ? qInfo.original : (qInfo.englishQuery || qInfo.original), pg, 15, B.providerTimeoutMs));
        }
        if (isEngOn('openlibrary') && (kind === 'all' || kind === 'books')) {
          addTask(`openlibrary:p${pg}`, 'openlibrary', () => fetchOpenLibraryPrecision(strictArabicOnly ? qInfo.original : (qInfo.englishQuery || qInfo.original), pg, 14, B.providerTimeoutMs));
        }
        if (mega && isEngOn('semanticscholar') && (kind === 'all' || kind === 'papers' || kind === 'pdf') && !strictArabicOnly && pg <= 2) {
          addTask(`s2:p${pg}`, 'semanticscholar', () => mega.searchSemanticScholar(qInfo.englishQuery || qInfo.original, { page: pg, limit: 16, timeoutMs: B.providerTimeoutMs }));
        }
        if (mega && isEngOn('hal') && !strictArabicOnly && pg <= 2) {
          addTask(`hal:p${pg}`, 'hal', () => mega.searchHalArchive(qInfo.englishQuery || qInfo.original, { page: pg, limit: 16, kind, timeoutMs: B.providerTimeoutMs }));
        }
        if (mega && isEngOn('arxiv') && (kind === 'all' || kind === 'papers' || kind === 'pdf') && !strictArabicOnly && pg === 1) {
          addTask(`arxiv:p${pg}`, 'arxiv', () => mega.searchArxivEcon(qInfo.englishQuery || qInfo.original, { page: 1, limit: 16, timeoutMs: B.providerTimeoutMs }));
        }
        if (mega && isEngOn('openaire') && !strictArabicOnly && pg === 1) {
          addTask(`openaire:p${pg}`, 'openaire', () => mega.searchOpenAire(qInfo.englishQuery || qInfo.original, { page: 1, limit: 16, timeoutMs: B.providerTimeoutMs }));
        }
        if (isEngOn('wikisource_ar') && qInfo.hasArabic && pg === 1) {
          if (mega && (kind === 'all' || kind === 'books')) {
            addTask('ws_ar:p1', 'wikisource_ar', () => mega.searchWikisourceAr(qInfo.original, { page: 1, limit: 12, timeoutMs: B.providerTimeoutMs }));
          }
          if (kind === 'all' || kind === 'papers') {
            addTask('wiki_ar:p1', 'wikipedia_ar', async () => {
              const t0 = Date.now();
              const raw = await fetchWikipediaLongArticles(qInfo.original, 1, 10).catch(() => []);
              if (window.GoldProtocol) window.GoldProtocol.recordProviderTelemetry('wikipedia_ar', { ok: true, httpStatus: 200, latencyMs: Date.now() - t0 });
              return raw.map((w) => window.GoldProtocol.createProvenancedRecord({ ...w, abstract: w.subtitle }, 'wikipedia_ar', 'ويكيبيديا العربية'));
            });
          }
        }
      }
    }

    const pendingTasks = tasks.filter((t) => !completedTasks.has(t.key));
    let cursor = 0, doneTasks = completedTasks.size;
    const totalTasks = tasks.length + 1;
    let stoppedReason = 'completed';

    async function runWorker() {
      while (cursor < pendingTasks.length) {
        if (activeSearchCtrl.cancelled) { stoppedReason = 'cancelled'; break; }
        while (activeSearchCtrl.paused && !activeSearchCtrl.cancelled) {
          onProgress({ status: 'paused', doneTasks, totalTasks, collectedCount: collected.length });
          await new Promise((r) => setTimeout(r, 250));
        }
        if (activeSearchCtrl.cancelled) { stoppedReason = 'cancelled'; break; }
        if (Date.now() - startMs > B.maxDurationMs) { stoppedReason = 'timeout_budget'; break; }
        if (collected.length >= B.maxRecords + localCorpus.length) { stoppedReason = 'record_budget'; break; }

        const task = pendingTasks[cursor++];
        onProgress({ status: 'running', currentProvider: task.pId, doneTasks, totalTasks, collectedCount: collected.length });
        try {
          const batch = await task.fn();
          if (Array.isArray(batch) && batch.length) collected = collected.concat(batch);
        } catch {}
        completedTasks.add(task.key);
        doneTasks++;

        await window.GoldProtocol.saveResumableSession({
          query: qClean, kind, strictArabicOnly, budget: B,
          completedTasks: Array.from(completedTasks),
          collected: collected.slice(0, B.maxRecords + 120),
          stoppedReason: cursor < pendingTasks.length ? 'in_progress' : 'completed'
        });

        const partialCons = window.GoldProtocol.consolidateRecords(collected);
        const partialRanked = window.GoldProtocol.evaluateAndRank(partialCons.records, qClean, { strictArabicOnly, kind, noShortAbstracts, domainStrict, excludeNarrowStudies, sortBy });
        onPartial({ ...partialRanked, consolidatedStats: partialCons, doneTasks, totalTasks });
      }
    }

    const workersCount = Math.min(Math.max(1, Number(B.concurrency) || 5), Math.max(1, pendingTasks.length));
    await Promise.all(Array.from({ length: workersCount }, () => runWorker()));
    activeSearchCtrl.status = stoppedReason;

    const cons = window.GoldProtocol.consolidateRecords(collected);
    const ranked = window.GoldProtocol.evaluateAndRank(cons.records, qClean, { strictArabicOnly, kind, noShortAbstracts, domainStrict, excludeNarrowStudies, sortBy });
    const finalResults = ranked.results.slice(0, B.maxRecords);

    await window.GoldProtocol.saveResumableSession({
      query: qClean, kind, strictArabicOnly, budget: B,
      completedTasks: Array.from(completedTasks),
      collected: collected.slice(0, B.maxRecords + 120),
      stoppedReason
    });

    return {
      results: finalResults,
      excludedByArabicGate: ranked.excludedByArabicGate,
      queryAnalysis: ranked.queryAnalysis,
      meta: {
        durationMs: Date.now() - startMs,
        providersQueried: activeProviders.length,
        stoppedReason,
        canResume: stoppedReason !== 'completed' && completedTasks.size < totalTasks,
        mergedDuplicates: cons.mergedDuplicates,
        preservedEditions: cons.preservedEditions,
        excludedArabicCount: ranked.excludedByArabicGate.length
      }
    };
  }

  async function searchAcademicUnified(query, { kind = 'all', page = 1 } = {}) {
    const qClean = String(query || '').trim();
    if (!qClean) return [];
    const enQ = translateQueryToAcademicEn(qClean);
    const jobs = [];
    if (kind === 'all' || kind === 'books') {
      const localMatch = CURATED_FULL_BOOKS.filter((b) =>
        window.GoldCore.normalizeArabic(`${b.title} ${b.author} ${b.subtitle}`).includes(window.GoldCore.normalizeArabic(qClean)) ||
        `${b.title} ${b.subtitle}`.toLowerCase().includes(enQ.toLowerCase().split(' ')[0])
      ).map((b) => ({ ...b, isBookCard: true, isFullBook: true, accessBadge: `📖 كتاب كامل • ${b.pages}`, accessType: 'open_full' }));
      jobs.push(Promise.resolve(localMatch));
      jobs.push(searchGutenbergLiveBooks(enQ, page).catch(() => []));
    }
    if (kind === 'all' || kind === 'papers') {
      jobs.push(fetchOpenAlexOpenPapers('C121955636|C162324750|C10138342', enQ, page, 14).catch(() => []));
      if (/[\u0600-\u06FF]/.test(qClean)) jobs.push(fetchWikipediaLongArticles(qClean, page, 8).catch(() => []));
    }
    const batches = await Promise.all(jobs);
    return dedupeItems(batches.flat());
  }

  async function extractCleanUrl(targetUrl) {
    const u = String(targetUrl || '').trim();
    if (!/^https?:\/\//i.test(u)) throw new Error('أدخل رابطاً يبدأ بـ http:// أو https://');
    const host = new URL(u).hostname;
    const rawHtml = await fetchTextSafe(u, 12000);
    if (rawHtml && rawHtml.length > 600) {
      const parsed = extractReadableMarkdownFromHtml(rawHtml, u);
      if (parsed.body.length >= 350) {
        return { id: 'url-' + Date.now(), title: parsed.title, subtitle: `نص كامل من ${host}`, source: host, lang: /[\u0600-\u06FF]/.test(parsed.body.slice(0, 400)) ? 'ar' : 'en', url: u, body: parsed.body };
      }
    }
    const jina = await fetchTextSafe(`https://r.jina.ai/${u}`, 13000);
    if (jina && jina.length > 350) {
      const tm = jina.match(/^Title:\s*(.+)$/m);
      const body = window.GoldCore.cleanImportedText(jina.replace(/^Title:.*\n?/m, '').replace(/^URL Source:.*\n?/m, '').replace(/^Markdown Content:\n?/m, ''));
      return { id: 'url-' + Date.now(), title: tm ? tm[1].trim() : host, subtitle: `نص كامل من ${host}`, source: host, lang: /[\u0600-\u06FF]/.test(body.slice(0, 400)) ? 'ar' : 'en', url: u, body };
    }
    throw new Error('الموقع محمي ضد السحب المباشر — افتح الرابط أو استورد الملف.');
  }

  async function resolveFullItem(it) {
    if (it.wsPageId && window.GoldMegaEngines && window.GoldMegaEngines.fetchWikisourceFullText) {
      try { const txt = await window.GoldMegaEngines.fetchWikisourceFullText(it.wsPageId); return { ...it, body: txt, lang: 'ar' }; } catch {}
    }
    if (it.iaIdentifier && window.GoldGoogleSearch && window.GoldGoogleSearch.downloadSourceRecord) {
      try { return await window.GoldGoogleSearch.downloadSourceRecord(it); } catch {}
    }
    if (it.body && it.body.length >= 500) return it;
    if (it.pageid) {
      const full = await fetchWikipediaFullText(it.pageid, it.lang || 'ar');
      return { ...it, ...full, pillar: it.pillar || 'accounting', category: it.category || 'موسوعة علمية' };
    }
    if (it.fullTextUrl && !/\.pdf(\?|$)/i.test(it.fullTextUrl)) {
      try {
        const pulled = await extractCleanUrl(it.fullTextUrl);
        if (pulled.body && pulled.body.length > (it.body || '').length) return { ...it, body: pulled.body, lang: pulled.lang };
      } catch {}
    }
    return it;
  }

  function runFirewallSelfTest() {
    const blocked = ['أغنية جميلة عن المال', 'بنك العراق يعلن أسعار الصرف اليوم', 'بنك الجزائر بيان صحفي', 'Pop Songs Lyrics Album', 'A Romance Novel'];
    const allowed = ['Principles of Financial Accounting', 'نظرية المحاسبة والإطار المفاهيمي IFRS', 'Cost Stickiness under IFRS'];
    return blocked.every((s) => !isAcademicAllowed(s)) && allowed.every((s) => isAcademicAllowed(s));
  }

  return {
    ACADEMIC_DISCIPLINES,
    CURATED_FULL_BOOKS,
    isAcademicAllowed,
    dedupeItems,
    loadSectionFullBooks,
    loadSectionPapers,
    loadGutenbergFullChapters,
    loadWikibookChapters,
    loadWikibookChapterBody,
    searchAcademicUnified,
    executePrecisionSearch,
    controlPrecisionSearch,
    probeProvider,
    probeAllProviders,
    discoverCitationReferences,
    extractCleanUrl,
    resolveFullItem,
    runFirewallSelfTest, clearMemoryCache
  };
})();
