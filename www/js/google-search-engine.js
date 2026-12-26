/* محرك بحث جوجل المتقدم والتصنيف الذكي AL-MIZAN V72.0:
   - يدعم 4 مسارات حقيقية وموثّقة لنتائج بحث جوجل (بعد إغلاق Google Custom Search JSON API رسمياً مطلع 2027):
     1) Serper.dev (نتائج جوجل ويب + Google Scholar حقيقية 100% — 2,500 بحث مجاني بلا بطاقة)
     2) SerpApi (نتائج جوجل ويب + Google Scholar — 250 بحث مجاني تتجدد شهرياً)
     3) Gemini Google Search Grounding (يستخدم مفتاح Gemini الموجود لديك مع أداة google_search الرسمية)
     4) Google Books API (مجاني بالكامل بلا مفتاح — يبحث في ملايين الكتب العربية والأجنبية)
   - يبني استعلامات جوجل الاحترافية (filetype:pdf / site:.edu / intitle: / العبارة المطابقة / السنة)
   - يصنّف كل نتيجة تلقائياً في 5 فئات واضحة: (ملفات PDF • أبحاث جامعية • كتب ومراجع • هيئات معايير • مقالات ويب) */
window.GoldGoogleSearch = (() => {
  'use strict';

  const CFG_KEY = 'mizan_v72_google_search_cfg';
  const ENC_GG_KEY = 'mizan_v74_enc_gg_keys';
  let unlockedGgKeys = null;
  const { sanitizeUrl, normalizeArabic } = window.GoldCore;

  const DOMAIN_PRESETS = {
    all: { label: 'الويب المفتوح بالكامل', dork: '' },
    academic: { label: 'الجامعات والمستودعات العلمية (.edu / .ac / ASJP / ResearchGate)', dork: '(site:.edu OR site:.ac OR site:asjp.cerist.dz OR site:researchgate.net OR site:academia.edu OR site:ekb.eg)' },
    standards: { label: 'هيئات المعايير والمحاسبة (IFRS / IFAC / SOCPA / AAOIFI)', dork: '(site:ifrs.org OR site:iasplus.com OR site:ifac.org OR site:socpa.org.sa OR site:aaoifi.com OR site:imf.org OR site:worldbank.org)' },
    arabic_libs: { label: 'مكتبات وموسوعات عربية مفتوحة (هنداوي / أرشيف / نور)', dork: '(site:hindawi.org OR site:archive.org OR site:noor-book.com OR site:ar.wikipedia.org OR site:shamela.ws)' }
  };

  const CATEGORIES = [
    { id: 'all', label: 'الكل' },
    { id: 'pdf', label: 'ملفات PDF' },
    { id: 'research', label: 'أبحاث جامعية' },
    { id: 'book', label: 'كتب ومراجع' },
    { id: 'standards', label: 'هيئات ومعايير' },
    { id: 'web', label: 'مقالات ويب' }
  ];

  function getConfig() {
    try {
      const raw = JSON.parse(localStorage.getItem(CFG_KEY) || '{}');
      return {
        provider: raw.provider || 'auto',
        serperKey: String((unlockedGgKeys && unlockedGgKeys.serperKey) || raw.serperKey || '').trim(),
        serpapiKey: String((unlockedGgKeys && unlockedGgKeys.serpapiKey) || raw.serpapiKey || '').trim(),
        country: raw.country || 'sa',
        lang: raw.lang || 'ar'
      };
    } catch {
      return { provider: 'auto', serperKey: '', serpapiKey: '', country: 'sa', lang: 'ar' };
    }
  }

  function saveConfig(patch = {}) {
    const next = { ...getConfig(), ...patch };
    const pinSec = window.GoldCore && window.GoldCore.PinLock && window.GoldCore.PinLock.getSessionSecret();
    if (pinSec && window.GoldCore.PinLock.isEnabled() && window.GoldCore.CryptoBox) {
      unlockedGgKeys = { serperKey: next.serperKey || '', serpapiKey: next.serpapiKey || '' };
      window.GoldCore.CryptoBox.encryptText(JSON.stringify(unlockedGgKeys), pinSec).then((enc) => {
        try { localStorage.setItem(ENC_GG_KEY, enc); } catch {}
      }).catch(() => {});
      try { localStorage.setItem(CFG_KEY, JSON.stringify({ ...next, serperKey: '', serpapiKey: '' })); } catch {}
    } else {
      try { localStorage.setItem(CFG_KEY, JSON.stringify(next)); } catch {}
    }
    return next;
  }

  async function unlockEncryptedKeys(pinSecret) {
    try {
      const enc = localStorage.getItem(ENC_GG_KEY);
      if (!enc || !pinSecret || !window.GoldCore || !window.GoldCore.CryptoBox) return false;
      unlockedGgKeys = JSON.parse(await window.GoldCore.CryptoBox.decryptText(enc, pinSecret));
      return true;
    } catch { return false; }
  }

  // سحب ملف PDF ثنائي مع بديل CapacitorHttp الأصيل على أندرويد لتجاوز قيود CORS!
  async function fetchPdfBinaryNativeSafe(url) {
    try {
      const resp = await fetch(url);
      if (resp.ok) {
        const ct = String(resp.headers.get('content-type') || '');
        if (ct.includes('pdf') || /\.pdf(\?|$)/i.test(url)) {
          const buf = await resp.arrayBuffer();
          if (buf.byteLength > 2000 && buf.byteLength <= 25 * 1024 * 1024) return buf;
        }
      }
    } catch {}
    try {
      const cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp;
      const isNative = Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
      if (isNative && cap && typeof cap.get === 'function') {
        const res = await cap.get({ url, responseType: 'blob', connectTimeout: 10000, readTimeout: 25000 });
        if (res && res.status >= 200 && res.status < 300 && typeof res.data === 'string' && res.data.length > 2000) {
          const b64 = res.data.replace(/^data:[^,]+,/, '');
          const bin = atob(b64);
          if (bin.length > 2000 && bin.length <= 25 * 1024 * 1024 && bin.slice(0, 4) === '%PDF') {
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            return bytes.buffer;
          }
        }
      }
    } catch {}
    return null;
  }

  // بناء استعلام جوجل متقدم بكافة المعاملات الاحترافية
  function buildAdvancedQuery(rawQuery, opts = {}) {
    let q = String(rawQuery || '').trim();
    if (!q) return '';
    if (opts.exactPhrase && !q.includes('"')) q = `"${q}"`;
    if (opts.inTitle && !/intitle:/i.test(q)) q = `intitle:${q}`;
    const parts = [q];
    if (opts.fileType && opts.fileType !== 'all') parts.push(`filetype:${opts.fileType}`);
    if (opts.customSite && opts.customSite.trim()) {
      const cleanSite = opts.customSite.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
      if (cleanSite) parts.push(`site:${cleanSite}`);
    } else if (opts.domainScope && DOMAIN_PRESETS[opts.domainScope] && DOMAIN_PRESETS[opts.domainScope].dork) {
      parts.push(DOMAIN_PRESETS[opts.domainScope].dork);
    }
    if (opts.yearFrom && /^\d{4}$/.test(String(opts.yearFrom))) {
      parts.push(`after:${Number(opts.yearFrom) - 1}-12-31`);
    }
    return parts.join(' ').trim();
  }

  function buildDirectGoogleUrl(rawQuery, opts = {}) {
    const q = buildAdvancedQuery(rawQuery, opts);
    if (opts.mode === 'scholar') {
      const ylo = opts.yearFrom && /^\d{4}$/.test(String(opts.yearFrom)) ? `&as_ylo=${opts.yearFrom}` : '';
      return `https://scholar.google.com/scholar?q=${encodeURIComponent(q)}&hl=${opts.lang === 'en' ? 'en' : 'ar'}${ylo}`;
    }
    const lr = opts.lang === 'ar' ? '&lr=lang_ar' : (opts.lang === 'en' ? '&lr=lang_en' : '');
    const tbs = opts.timeRange === 'year' ? '&tbs=qdr:y' : (opts.timeRange === 'month' ? '&tbs=qdr:m' : '');
    return `https://www.google.com/search?q=${encodeURIComponent(q)}&hl=${opts.lang === 'en' ? 'en' : 'ar'}${lr}${tbs}`;
  }

  // تصنيف ذكي وتلقائي لنتائج جوجل إلى 5 فئات واضحة
  function classifyResult(url, title = '', snippet = '', hintKind = '') {
    const u = String(url || '').toLowerCase();
    const s = `${title} ${snippet}`.toLowerCase();
    const isPdf = /\.pdf(\?|#|$)/i.test(u) || /\/pdf\b|filetype:pdf|\[pdf\]/i.test(`${u} ${title}`);
    if (isPdf) return { id: 'pdf', label: 'ملف PDF', isPdf: true };
    if (/ifrs\.org|iasplus\.com|ifac\.org|socpa\.org|aaoifi\.com|imf\.org|worldbank\.org|oecd\.org|bis\.org|fasb\.org/.test(u)) {
      return { id: 'standards', label: 'هيئة ومعايير', isPdf: false };
    }
    if (hintKind === 'book' || /books\.google|hindawi\.org|noor-book|archive\.org\/details|openlibrary\.org|gutenberg\.org|kotobati|shamela/.test(u) || /كتاب|مؤلف|الطبعة/.test(title)) {
      return { id: 'book', label: 'كتاب ومرجع', isPdf: false };
    }
    if (hintKind === 'scholar' || /\.edu\b|\.ac\.[a-z]{2}\b|scholar\.google|researchgate|academia\.edu|asjp\.cerist|ekb\.eg|openalex|doaj\.org|doi\.org|sciencedirect|springer|wiley|tandfonline|jstor|ssrn|arxiv\.org/.test(u) || /رسالة ماجستير|دكتوراه|مجلة علمية|بحث محكم|دراسة تطبيقية/.test(s)) {
      return { id: 'research', label: 'بحث جامعي', isPdf: false };
    }
    return { id: 'web', label: 'مقال ويب', isPdf: false };
  }

  function extractDomain(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
  }

  // دالة HTTP آمنة تدعم CapacitorHttp الأصيل على أندرويد (بلا CORS)
  async function smartFetchJson(url, opts = {}) {
    const method = opts.method || 'GET';
    const headers = opts.headers || {};
    const body = opts.body;
    const timeoutMs = opts.timeoutMs || 14000;
    const cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp;
    const isNative = Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());

    if (isNative && cap) {
      const fn = method === 'POST' ? cap.post : cap.get;
      if (typeof fn === 'function') {
        const res = await fn({ url, headers, data: body, connectTimeout: 10000, readTimeout: timeoutMs });
        const data = typeof res.data === 'string' ? (() => { try { return JSON.parse(res.data); } catch { return {}; } })() : (res.data || {});
        return { ok: res.status >= 200 && res.status < 300, status: res.status, data };
      }
    }
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetch(url, {
        method,
        headers,
        body: method === 'POST' ? JSON.stringify(body) : undefined,
        signal: ctrl.signal
      });
      const data = await r.json().catch(() => ({}));
      return { ok: r.ok, status: r.status, data };
    } finally {
      clearTimeout(tm);
    }
  }

  function toProtocolRecord(raw, sourceId, sourceName) {
    if (window.GoldMegaEngines && !window.GoldMegaEngines.isCleanAcademic(raw.title, raw.snippet)) return null;
    const cls = classifyResult(raw.url, raw.title, raw.snippet, raw.hintKind);
    const domain = extractDomain(raw.url);
    const base = {
      id: raw.id || `gg-${sourceId}-${Math.abs(hashStr(`${raw.url}|${raw.title}`))}`,
      kind: cls.id === 'book' ? 'book' : 'paper',
      isBookCard: cls.id === 'book',
      isPdfLink: cls.isPdf,
      googleCategory: cls.id,
      googleCategoryLabel: cls.label,
      title: String(raw.title || '').trim(),
      author: String(raw.author || domain || '').trim(),
      year: String(raw.year || '').trim(),
      publisher: String(raw.publisher || domain || '').trim(),
      journal: cls.id === 'research' ? (raw.publisher || domain) : '',
      isbn: raw.isbn || '',
      doi: raw.doi || '',
      citedByCount: Number(raw.citedByCount) || 0,
      abstract: String(raw.snippet || '').trim(),
      subtitle: String(raw.snippet || domain || '').trim(),
      sourceLabel: `${sourceName}${domain ? ` • ${domain}` : ''}`,
      accessType: cls.isPdf || raw.isOpen ? 'open_full' : 'metadata',
      lang: raw.lang || (/[\u0600-\u06FF]/.test(`${raw.title} ${raw.snippet}`) ? 'ar' : 'en'),
      url: sanitizeUrl(raw.url || ''),
      fullTextUrl: sanitizeUrl(raw.pdfUrl || raw.url || ''),
      body: raw.body || ''
    };
    return window.GoldProtocol ? window.GoldProtocol.createProvenancedRecord(base, sourceId, sourceName) : base;
  }

  function hashStr(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return h;
  }

  // ==================== 1. Serper.dev (Google Web + Google Scholar حقيقي 100%) ====================
  async function searchSerper(query, opts = {}) {
    const cfg = getConfig();
    if (!cfg.serperKey) return { ok: false, items: [], reason: 'no_key' };
    const isScholar = opts.mode === 'scholar';
    const endpoint = isScholar ? 'https://google.serper.dev/scholar' : 'https://google.serper.dev/search';
    const builtQ = buildAdvancedQuery(query, opts);
    const payload = {
      q: builtQ,
      hl: opts.lang === 'en' ? 'en' : 'ar',
      gl: cfg.country || 'sa',
      num: Math.min(20, Number(opts.limit) || 15),
      page: Math.max(1, Number(opts.page) || 1)
    };
    if (!isScholar && opts.timeRange === 'year') payload.tbs = 'qdr:y';
    if (!isScholar && opts.timeRange === 'month') payload.tbs = 'qdr:m';

    const r = await smartFetchJson(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-KEY': cfg.serperKey },
      body: payload,
      timeoutMs: 13000
    });
    if (!r.ok) return { ok: false, items: [], status: r.status, error: (r.data && r.data.message) || `HTTP ${r.status}` };
    const organic = Array.isArray(r.data && r.data.organic) ? r.data.organic : [];
    const items = organic.map((it) => toProtocolRecord({
      title: it.title,
      url: it.link,
      pdfUrl: it.pdfUrl || (/\.pdf(\?|$)/i.test(String(it.link || '')) ? it.link : ''),
      snippet: it.snippet || '',
      author: it.publicationInfo || '',
      year: it.year ? String(it.year) : ((String(it.date || it.publicationInfo || '').match(/\b(19|20)\d{2}\b/) || [])[0] || ''),
      citedByCount: Number(it.citedBy) || 0,
      hintKind: isScholar ? 'scholar' : ''
    }, isScholar ? 'google_scholar' : 'google_web', isScholar ? 'Google Scholar (Serper)' : 'Google Search (Serper)')).filter(Boolean);
    return { ok: true, items, status: r.status };
  }

  // ==================== 2. SerpApi (Google Web + Google Scholar — 250 بحث مجاني شهرياً) ====================
  async function searchSerpApi(query, opts = {}) {
    const cfg = getConfig();
    if (!cfg.serpapiKey) return { ok: false, items: [], reason: 'no_key' };
    const isScholar = opts.mode === 'scholar';
    const engine = isScholar ? 'google_scholar' : 'google';
    const builtQ = buildAdvancedQuery(query, opts);
    const start = Math.max(0, ((Number(opts.page) || 1) - 1) * 10);
    const hl = opts.lang === 'en' ? 'en' : 'ar';
    const ylo = (isScholar && opts.yearFrom && /^\d{4}$/.test(String(opts.yearFrom))) ? `&as_ylo=${opts.yearFrom}` : '';
    const url = `https://serpapi.com/search.json?engine=${engine}&q=${encodeURIComponent(builtQ)}&hl=${hl}&num=15&start=${start}${ylo}&api_key=${encodeURIComponent(cfg.serpapiKey)}`;

    const r = await smartFetchJson(url, { method: 'GET', timeoutMs: 14000 });
    if (!r.ok) return { ok: false, items: [], status: r.status, error: (r.data && r.data.error) || `HTTP ${r.status}` };
    const organic = Array.isArray(r.data && r.data.organic_results) ? r.data.organic_results : [];
    const items = organic.map((it) => {
      const pdfRes = Array.isArray(it.resources) ? it.resources.find((x) => /pdf/i.test(String(x.file_format || x.link || ''))) : null;
      return toProtocolRecord({
        title: it.title,
        url: it.link,
        pdfUrl: (pdfRes && pdfRes.link) || (/\.pdf(\?|$)/i.test(String(it.link || '')) ? it.link : ''),
        snippet: it.snippet || '',
        author: (it.publication_info && it.publication_info.summary) || '',
        year: ((String((it.publication_info && it.publication_info.summary) || it.date || '').match(/\b(19|20)\d{2}\b/) || [])[0] || ''),
        citedByCount: Number(it.inline_links && it.inline_links.cited_by && it.inline_links.cited_by.total) || 0,
        hintKind: isScholar ? 'scholar' : ''
      }, isScholar ? 'google_scholar' : 'google_web', isScholar ? 'Google Scholar (SerpApi)' : 'Google Search (SerpApi)');
    }).filter(Boolean);
    return { ok: true, items, status: r.status };
  }

  // ==================== 3. Gemini Grounding with Google Search (عبر مفتاح Gemini الموجود لديك!) ====================
  async function searchGeminiGoogleGrounding(query, opts = {}) {
    if (!window.GoldGemini) return { ok: false, items: [], reason: 'no_gemini' };
    const gCfg = window.GoldGemini.getConfig();
    const apiKey = (gCfg.freeKey || gCfg.paidKey || '').trim();
    if (!apiKey) return { ok: false, items: [], reason: 'no_key' };

    const builtQ = buildAdvancedQuery(query, opts);
    const model = gCfg.freeModel || 'gemini-3.8-flash';
    const url = `${(gCfg.baseUrl || 'https://generativelanguage.googleapis.com').replace(/\/+$/, '')}/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const body = {
      contents: [{ role: 'user', parts: [{ text: `ابحث في جوجل عن مصادر وكتب وأبحاث علمية موثوقة حول: ${builtQ}\nلخّص أهم المراجع التي وجدتها بنقاط مختصرة دون اختلاق أي رابط.` }] }],
      tools: [{ google_search: {} }],
      generationConfig: { temperature: 0.2 }
    };

    const r = await smartFetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, timeoutMs: 18000 });
    if (!r.ok) return { ok: false, items: [], status: r.status, error: (r.data && r.data.error && r.data.error.message) || `HTTP ${r.status}` };

    const cand = r.data && r.data.candidates && r.data.candidates[0];
    const gMeta = cand && cand.groundingMetadata;
    const chunks = (gMeta && Array.isArray(gMeta.groundingChunks)) ? gMeta.groundingChunks : [];
    const aiSummary = ((cand && cand.content && cand.content.parts) || []).map((p) => p.text || '').join('\n').trim();

    const items = chunks
      .filter((c) => c && c.web && c.web.uri)
      .map((c) => toProtocolRecord({
        title: c.web.title || extractDomain(c.web.uri) || 'مصدر من بحث جوجل',
        url: c.web.uri,
        snippet: `مصدر موثّق مسترجع مباشرةً من فهرس Google Search عبر Gemini Grounding (${extractDomain(c.web.uri)})`,
        lang: /[\u0600-\u06FF]/.test(c.web.title || '') ? 'ar' : 'en'
      }, 'google_grounding', 'Google Search (Gemini)')).filter(Boolean);

    return { ok: true, items, aiSummary, status: r.status };
  }

  // ==================== 4. Google Books API (مجاني 100% بلا مفتاح!) ====================
  async function searchGoogleBooks(query, opts = {}) {
    const startIndex = Math.max(0, ((Number(opts.page) || 1) - 1) * 12);
    const langParam = opts.lang === 'ar' ? '&langRestrict=ar' : (opts.lang === 'en' ? '&langRestrict=en' : '');
    const q = opts.inTitle ? `intitle:${query}` : query;
    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&printType=books&startIndex=${startIndex}&maxResults=12${langParam}`;

    const r = await smartFetchJson(url, { method: 'GET', timeoutMs: 11000 });
    if (!r.ok) return { ok: false, items: [], status: r.status };
    const vols = Array.isArray(r.data && r.data.items) ? r.data.items : [];
    const items = vols.map((v) => {
      const info = v.volumeInfo || {};
      const acc = v.accessInfo || {};
      const isbnObj = (info.industryIdentifiers || []).find((x) => x.type === 'ISBN_13') || (info.industryIdentifiers || [])[0];
      const desc = String(info.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const isPublic = Boolean(acc.publicDomain || acc.viewability === 'ALL_PAGES');
      const pdfLink = (acc.pdf && acc.pdf.isAvailable && acc.pdf.downloadLink) ? acc.pdf.downloadLink : '';
      return toProtocolRecord({
        id: `gbooks-${v.id}`,
        title: info.title || 'كتاب من كتب جوجل',
        author: (info.authors || []).join('، '),
        year: info.publishedDate ? String(info.publishedDate).slice(0, 4) : '',
        publisher: info.publisher || 'Google Books',
        isbn: isbnObj ? isbnObj.identifier : '',
        snippet: desc.slice(0, 260) || `${(info.authors || []).join('، ')} • ${info.publisher || ''}`,
        url: info.previewLink || info.infoLink || '',
        pdfUrl: pdfLink,
        isOpen: isPublic || Boolean(pdfLink),
        lang: info.language === 'ar' ? 'ar' : (info.language || 'en'),
        hintKind: 'book',
        body: desc ? `## بطاقة كتاب — كتب جوجل (Google Books)\n- **العنوان:** ${info.title || ''}\n- **المؤلف:** ${(info.authors || []).join('، ') || 'غير محدد'}\n- **الناشر / السنة:** ${info.publisher || '—'} (${info.publishedDate || '—'})\n- **ISBN:** ${isbnObj ? isbnObj.identifier : '—'}\n\n## الملخص\n${desc}` : ''
      }, 'google_books', 'Google Books');
    }).filter(Boolean);
    return { ok: true, items, status: r.status };
  }

  // ==================== التنفيذ الموحّد لبحث جوجل حسب الإعداد المتاح ====================
  async function executeGoogleSearch(rawQuery, opts = {}) {
    const q = String(rawQuery || '').trim();
    if (!q) return { items: [], activeEngine: 'none', directGoogleUrl: '', errors: [] };

    const cfg = getConfig();
    const mode = opts.mode || 'web'; // web | scholar | gbooks | all
    const directGoogleUrl = buildDirectGoogleUrl(q, opts);
    const errors = [];
    let collected = [];
    const enginesUsed = [];
    let aiGroundingSummary = '';

    const pagesToPull = Math.min(3, Math.max(1, Number(opts.pages) || 2));
    // 1. Google Books مجاني دائماً (متعدد الصفحات لجلب عشرات الكتب العربية والأجنبية!)
    if (mode === 'gbooks' || mode === 'all') {
      const gbPages = await Promise.all(Array.from({ length: pagesToPull }, (_, i) => searchGoogleBooks(q, { ...opts, page: i + 1 }).catch(() => ({ ok: false, items: [] }))));
      const gbAll = gbPages.flatMap((x) => (x.ok ? x.items : []));
      if (gbAll.length) { collected = collected.concat(gbAll); enginesUsed.push(`Google Books (${gbAll.length})`); }
    }

    // 2. Google Web / Scholar عبر أفضل مزود مهيّأ (Serper -> SerpApi -> Gemini Grounding)
    if (mode !== 'gbooks') {
      const order = cfg.provider === 'serper' ? ['serper', 'serpapi', 'gemini_grounding']
        : (cfg.provider === 'serpapi' ? ['serpapi', 'serper', 'gemini_grounding']
        : (cfg.provider === 'gemini_grounding' ? ['gemini_grounding', 'serper', 'serpapi']
        : ['serper', 'serpapi', 'gemini_grounding']));

      let gotSerp = false;
      for (const eng of order) {
        if (gotSerp) break;
        if (eng === 'serper' && cfg.serperKey) {
          const sRes = await Promise.all(Array.from({ length: pagesToPull }, (_, i) => searchSerper(q, { ...opts, page: i + 1 }).catch((e) => ({ ok: false, items: [], error: e.message }))));
          const r = { ok: sRes.some((x) => x.ok), items: sRes.flatMap((x) => x.items || []), error: (sRes.find((x) => x.error) || {}).error };
          if (r.ok && r.items.length) { collected = collected.concat(r.items); enginesUsed.push(mode === 'scholar' ? 'Google Scholar (Serper)' : 'Google Search (Serper)'); gotSerp = true; }
          else if (r.error) errors.push(`Serper: ${r.error}`);
        } else if (eng === 'serpapi' && cfg.serpapiKey) {
          const saRes = await Promise.all(Array.from({ length: Math.min(2, pagesToPull) }, (_, i) => searchSerpApi(q, { ...opts, page: i + 1 }).catch((e) => ({ ok: false, items: [], error: e.message }))));
          const r = { ok: saRes.some((x) => x.ok), items: saRes.flatMap((x) => x.items || []), error: (saRes.find((x) => x.error) || {}).error };
          if (r.ok && r.items.length) { collected = collected.concat(r.items); enginesUsed.push(mode === 'scholar' ? 'Google Scholar (SerpApi)' : 'Google Search (SerpApi)'); gotSerp = true; }
          else if (r.error) errors.push(`SerpApi: ${r.error}`);
        } else if (eng === 'gemini_grounding') {
          const r = await searchGeminiGoogleGrounding(q, opts).catch((e) => ({ ok: false, items: [], error: e.message }));
          if (r.ok && r.items.length) { collected = collected.concat(r.items); aiGroundingSummary = r.aiSummary || ''; enginesUsed.push('Google Search (Gemini)'); gotSerp = true; }
          else if (r.error) errors.push(`Gemini Search: ${r.error}`);
        }
      }
    }

    return {
      items: collected,
      enginesUsed,
      hasLiveGoogleWeb: enginesUsed.some((e) => /Serper|SerpApi|Gemini/i.test(e)),
      aiGroundingSummary,
      builtQuery: buildAdvancedQuery(q, opts),
      directGoogleUrl,
      errors
    };
  }

  // تحميل حقيقي لمصدر فردي (صفحة ويب أو ملف PDF مباشر) مع التوثيق
  async function downloadSourceRecord(rec, onProgress = () => {}) {
    if (rec.wsPageId && window.GoldMegaEngines && window.GoldMegaEngines.fetchWikisourceFullText) {
      onProgress('جاري سحب نص الكتاب العربي...');
      try {
        const txt = await window.GoldMegaEngines.fetchWikisourceFullText(rec.wsPageId);
        return { ...rec, body: txt, lang: 'ar' };
      } catch {}
    }
    let url = sanitizeUrl(rec.fullTextUrl || rec.url || '');
    if (rec.iaIdentifier && window.GoldMegaEngines && window.GoldMegaEngines.resolveArchiveDirectPdf) {
      onProgress('جاري فك رابط PDF المباشر من الأرشيف...');
      try {
        const direct = await window.GoldMegaEngines.resolveArchiveDirectPdf(rec.iaIdentifier);
        if (direct) { url = sanitizeUrl(direct); rec = { ...rec, fullTextUrl: url, isPdfLink: /\.pdf(\?|$)/i.test(url) }; }
      } catch {}
    }
    if (!url) return rec;

    // 1. ربط تنزيل PDF من البحث مباشرةً بـ GoldBinaryDownloader (فحص Magic Bytes + SHA-256 + سجل التنزيلات!)
    if (rec.isPdfLink || /\.pdf(\?|#|$)/i.test(url)) {
      onProgress('جاري التنزيل الثنائي وفحص SHA-256...');
      if (window.GoldBinaryDownloader && window.GoldBinaryDownloader.downloadAndArchiveDocument) {
        try {
          const res = await window.GoldBinaryDownloader.downloadAndArchiveDocument({
            url, title: rec.title || 'مستند PDF', sourceName: rec.sourceLabel || 'محرك البحث', expectedKind: 'pdf'
          });
          if (res && res.ok && res.doc) return { ...rec, ...res.doc, rawFileId: res.rawFileId, sha256: res.sha256 };
          if (res && res.ok && res.duplicate) return { ...rec, rawFileId: res.rawFileId, sha256: res.sha256 };
        } catch {}
      }
      try {
        const buf = await fetchPdfBinaryNativeSafe(url);
        if (buf && buf.byteLength > 2000 && window.GoldBinaryDownloader) {
          const arch = await window.GoldBinaryDownloader.archiveVerifiedBinary({
            buffer: buf, filename: `${(rec.title || 'document').slice(0, 60)}.pdf`,
            mime: 'application/pdf', sourceUrl: url, sourceName: rec.sourceLabel || 'محرك البحث', author: rec.author || ''
          });
          if (arch && arch.ok && arch.doc) return { ...rec, ...arch.doc, rawFileId: arch.rawFileId, sha256: arch.sha256 };
        }
      } catch {}
      // إن منع الخادم السحب المباشر للملف الثنائي، نحفظ البطاقة المرجعية كاملة مع رابط التنزيل المباشر
      return {
        ...rec,
        body: rec.body || `## مرجع PDF من بحث جوجل\n- **العنوان:** ${rec.title}\n- **المصدر:** ${rec.sourceLabel || ''}\n- **رابط التحميل المباشر:** ${url}\n\n## الملخص\n${rec.subtitle || 'افتح الرابط الأصلي بالأسفل لتحميل ملف PDF مباشرة في متصفح الهاتف.'}`
      };
    }

    // 2. إذا كان صفحة ويب/مقال/بحث HTML — سحب النص المقروء الكامل أوفلاين!
    if ((!rec.body || rec.body.length < 320) && window.GoldAcademic && window.GoldAcademic.extractCleanUrl) {
      onProgress('جاري استخلاص النص الكامل...');
      try {
        const pulled = await window.GoldAcademic.extractCleanUrl(url);
        if (pulled && pulled.body && pulled.body.length >= 250) {
          return { ...rec, body: pulled.body, lang: pulled.lang || rec.lang };
        }
      } catch {}
    }
    return {
      ...rec,
      body: rec.body || `## مرجع محفوظ من بحث جوجل\n- **العنوان:** ${rec.title}\n- **المصدر:** ${rec.sourceLabel || ''}\n- **الرابط:** ${url}\n\n## الملخص\n${rec.subtitle || ''}`
    };
  }

  return {
    DOMAIN_PRESETS,
    CATEGORIES,
    getConfig,
    saveConfig,
    unlockEncryptedKeys,
    buildAdvancedQuery,
    buildDirectGoogleUrl,
    classifyResult,
    searchSerper,
    searchSerpApi,
    searchGeminiGoogleGrounding,
    searchGoogleBooks,
    executeGoogleSearch,
    downloadSourceRecord
  };
})();
