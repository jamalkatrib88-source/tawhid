/* منظومة محركات الأبحاث والكتب العملاقة AL-MIZAN V73.0 (14 محركاً حقيقياً بالتوازي):
   المحرّكات المضافة هنا (مجانية بالكامل بلا مفاتيح API):
   1. Internet Archive (archive.org) — مئات آلاف الكتب العربية والإنجليزية الكاملة PDF/EPUB مع فك رابط PDF المباشر
   2. DOAB (directory.doabooks.org) — كتب أكاديمية محكّمة مفتوحة الوصول 100%
   3. World Bank Documents API (search.worldbank.org) — تقارير وكتب اقتصادية ومالية عربية وإنجليزية كاملة PDF
   4. Semantic Scholar (api.semanticscholar.org) — أبحاث محكّمة + روابط OpenAccess PDF + عدد الاستشهادات
   5. HAL Open Archive (api.archives-ouvertes.fr) — رسائل جامعية وكتب وأبحاث كاملة PDF
   6. arXiv Economics & Finance (export.arxiv.org) — أوراق اقتصاد ومالية كمّية كاملة PDF
   7. OpenAIRE Open Research (api.openaire.eu) — ملايين الأبحاث والكتب الأوروبية والعالمية مفتوحة الوصول
   8. Wikisource Arabic (ar.wikisource.org) — كتب ونصوص عربية كاملة مفتوحة
   + جدار حماية صارم ضد الطبخ والروايات والأغاني والرياضة والأخبار والمحتوى غير ذي الصلة! */
window.GoldMegaEngines = (() => {
  'use strict';

  const { sanitizeUrl, normalizeArabic } = window.GoldCore;

  // جدار الحماية الموسّع: يحظر نهائياً الطبخ، الوصفات، الأغاني، الروايات، الرياضة، الأزياء، والأخبار!
  const STRICT_NOISE_RE = new RegExp([
    'طبخ', 'وصفات', 'مطبخ', 'أكلات', 'حلويات', 'معجنات', 'طهي', 'رجيم', 'تخسيس', 'مكياج', 'أزياء', 'تجميل',
    'أغنية', 'أغاني', 'كلمات أغنية', 'ألبوم', 'موسيقى', 'مهرجان', 'رواية', 'قصيدة', 'ديوان شعر', 'فيلم', 'مسلسل',
    'مباراة', 'كرة قدم', 'تفسير الأحلام', 'أبراج', 'حظك اليوم', 'خبر عاجل', 'بيان صحفي', 'أسعار الصرف اليوم',
    'بنك العراق', 'بنك الجزائر', 'سعر الدولار اليوم', 'سعر الذهب اليوم',
    '\\bcookbook\\b', '\\bcooking\\b', '\\brecipe\\b', '\\brecipes\\b', '\\bbaking\\b', '\\bkitchen\\b', '\\bculinary\\b',
    '\\bfashion\\b', '\\bmakeup\\b', '\\blyrics\\b', '\\bsong\\b', '\\bsongs\\b', '\\balbum\\b', '\\bmusic\\b',
    '\\bnovel\\b', '\\bfiction\\b', '\\bpoetry\\b', '\\bromance\\b', '\\bthriller\\b', '\\bcomic\\b', '\\bmanga\\b',
    '\\bcoloring book\\b', '\\bhoroscope\\b', '\\bfootball\\b', '\\bsoccer\\b', '\\bgaming\\b', '\\bpress release\\b', '\\bbreaking news\\b'
  ].join('|'), 'i');

  const ENGINE_CATALOG = [
    { id: 'google_web', name: 'Google Web (جوجل)', kind: 'both', freeNoKey: false, desc: 'نتائج جوجل الحقيقية (Serper / SerpApi / Gemini)' },
    { id: 'google_scholar', name: 'Google Scholar', kind: 'papers', freeNoKey: false, desc: 'باحث جوجل العلمي للأبحاث والاستشهادات' },
    { id: 'google_books', name: 'Google Books', kind: 'books', freeNoKey: true, desc: 'كتب جوجل العربية والأجنبية (مجاني بلا مفتاح)' },
    { id: 'internet_archive', name: 'Internet Archive', kind: 'books', freeNoKey: true, desc: 'أكبر أرشيف كتب PDF/EPUB عربية وعالمية كاملة' },
    { id: 'doab', name: 'DOAB (كتب محكّمة)', kind: 'books', freeNoKey: true, desc: 'دليل الكتب الأكاديمية المحكّمة مفتوحة الوصول' },
    { id: 'openlibrary', name: 'Open Library', kind: 'books', freeNoKey: true, desc: 'فهرس الكتب والطبعات وروابط الأرشيف' },
    { id: 'worldbank', name: 'World Bank (PDF)', kind: 'both', freeNoKey: true, desc: 'كتب وتقارير اقتصادية ومالية عربية وإنجليزية PDF' },
    { id: 'openalex', name: 'OpenAlex', kind: 'both', freeNoKey: true, desc: 'كتب وأبحاث محكّمة + عربي + استشهادات' },
    { id: 'doaj', name: 'DOAJ', kind: 'papers', freeNoKey: true, desc: 'مجلات علمية محكّمة مفتوحة (تضم مجلات عربية)' },
    { id: 'crossref', name: 'Crossref DOI', kind: 'both', freeNoKey: true, desc: 'كتب وأبحاث موثّقة بأرقام DOI والناشرين' },
    { id: 'semanticscholar', name: 'Semantic Scholar', kind: 'papers', freeNoKey: true, desc: 'أبحاث محكّمة + روابط PDF مفتوحة واستشهادات' },
    { id: 'hal', name: 'HAL Archive', kind: 'both', freeNoKey: true, desc: 'رسائل جامعية وكتب وأبحاث كاملة PDF' },
    { id: 'arxiv', name: 'arXiv Econ/Fin', kind: 'papers', freeNoKey: true, desc: 'أوراق اقتصاد ومالية كمية كاملة PDF' },
    { id: 'openaire', name: 'OpenAIRE', kind: 'both', freeNoKey: true, desc: 'بوابة الأبحاث والكتب الأوروبية المفتوحة' },
    { id: 'wikisource_ar', name: 'ويكي مصدر وموسوعة', kind: 'both', freeNoKey: true, desc: 'نصوص وكتب ومقالات عربية طويلة كاملة' }
  ];

  function isCleanAcademic(title = '', desc = '') {
    const t = String(title || '').trim();
    if (t.length < 5) return false;
    return !STRICT_NOISE_RE.test(`${t} ${desc || ''}`);
  }

  async function safeGetText(url, timeoutMs = 11000) {
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetch(url, { signal: ctrl.signal });
      if (r.ok) return await r.text();
    } catch {} finally { clearTimeout(tm); }
    try {
      const cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp;
      if (cap && typeof cap.get === 'function') {
        const res = await cap.get({ url, connectTimeout: 8500, readTimeout: timeoutMs });
        if (res && res.status >= 200 && res.status < 300) return typeof res.data === 'string' ? res.data : JSON.stringify(res.data || '');
      }
    } catch {}
    return '';
  }

  async function safeGetJson(url, timeoutMs = 11000) {
    const t = await safeGetText(url, timeoutMs);
    if (!t) return null;
    try { return JSON.parse(t); } catch { return null; }
  }

  function wrapRec(raw, srcId, srcName) {
    if (!isCleanAcademic(raw.title, raw.abstract || raw.subtitle)) return null;
    const base = {
      ...raw,
      url: sanitizeUrl(raw.url || raw.fullTextUrl || ''),
      fullTextUrl: sanitizeUrl(raw.fullTextUrl || raw.url || '')
    };
    return window.GoldProtocol ? window.GoldProtocol.createProvenancedRecord(base, srcId, srcName) : base;
  }

  // ==================== 1. Internet Archive (كتب كاملة عربية وإنجليزية PDF/EPUB!) ====================
  async function searchInternetArchive(query, opts = {}) {
    const page = Math.max(1, Number(opts.page) || 1);
    const rows = Math.min(30, Number(opts.limit) || 22);
    const lang = opts.lang || 'all';
    const safeQ = String(query || '').replace(/[()":]/g, ' ').trim();
    if (!safeQ) return [];
    const langClause = lang === 'ar' ? ' AND language:(Arabic OR ara OR ar)' : (lang === 'en' ? ' AND language:(English OR eng OR en)' : '');
    const iaQ = `(title:(${safeQ}) OR subject:(${safeQ}) OR description:(${safeQ})) AND mediatype:texts${langClause}`;
    const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(iaQ)}&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=year&fl[]=publisher&fl[]=description&fl[]=language&fl[]=downloads&fl[]=format&sort[]=downloads+desc&rows=${rows}&page=${page}&output=json`;
    const d = await safeGetJson(url, opts.timeoutMs || 12000);
    const docs = (d && d.response && Array.isArray(d.response.docs)) ? d.response.docs : [];
    return docs.map((doc) => {
      const id = doc.identifier;
      if (!id || !doc.title) return null;
      const title = Array.isArray(doc.title) ? doc.title[0] : String(doc.title);
      const author = Array.isArray(doc.creator) ? doc.creator.slice(0, 3).join('، ') : String(doc.creator || '');
      const desc = Array.isArray(doc.description) ? doc.description[0] : String(doc.description || '');
      const cleanDesc = desc.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const fmts = Array.isArray(doc.format) ? doc.format.join(' ') : String(doc.format || '');
      const hasPdf = /pdf/i.test(fmts);
      const docLang = Array.isArray(doc.language) ? doc.language.join(' ') : String(doc.language || '');
      const isAr = /ara|arabic/i.test(docLang) || /[\u0600-\u06FF]/.test(`${title} ${cleanDesc}`);
      return wrapRec({
        id: `ia-${id}`,
        iaIdentifier: id,
        kind: 'book',
        isBookCard: true,
        isFullBook: true,
        isPdfLink: hasPdf,
        isOpenAccess: true,
        googleCategory: hasPdf ? 'pdf' : 'book',
        title,
        author,
        year: doc.year ? String(doc.year).slice(0, 4) : '',
        publisher: Array.isArray(doc.publisher) ? doc.publisher[0] : String(doc.publisher || 'Internet Archive'),
        citedByCount: Number(doc.downloads) || 0,
        abstract: cleanDesc.slice(0, 400),
        subtitle: cleanDesc.slice(0, 220) || `${author ? author + ' • ' : ''}كتاب كامل على Internet Archive (${Number(doc.downloads) || 0} تحميل)`,
        sourceLabel: `Internet Archive • ${hasPdf ? 'كتاب PDF كامل' : 'كتاب كامل'}`,
        accessType: 'open_full',
        lang: isAr ? 'ar' : 'en',
        url: `https://archive.org/details/${encodeURIComponent(id)}`,
        fullTextUrl: hasPdf ? `https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(id)}.pdf` : `https://archive.org/details/${encodeURIComponent(id)}`,
        body: `## كتاب كامل من Internet Archive\n- **العنوان:** ${title}\n- **المؤلف:** ${author || 'غير محدد'}\n- **السنة:** ${doc.year || '—'} • **عدد التحميلات:** ${Number(doc.downloads) || 0}\n- **صفحة الكتاب:** https://archive.org/details/${encodeURIComponent(id)}\n\n## الوصف\n${cleanDesc || 'اضغط زر «تحميل ↓» لجلب ملف PDF الأصلي وحفظه أوفلاين في مكتبتك.'}`
      }, 'internet_archive', 'Internet Archive');
    }).filter(Boolean);
  }

  // فك الرابط المباشر الحقيقي لأكبر ملف PDF أو نص داخل أرشيف الإنترنت عبر metadata API!
  async function resolveArchiveDirectPdf(iaIdentifier) {
    if (!iaIdentifier) return '';
    const d = await safeGetJson(`https://archive.org/metadata/${encodeURIComponent(iaIdentifier)}/files`, 9000);
    const files = (d && Array.isArray(d.result)) ? d.result : [];
    const pdfs = files
      .filter((f) => f && f.name && /\.pdf$/i.test(f.name) && !/_bw\.pdf$/i.test(f.name))
      .sort((a, b) => (Number(a.size) || 0) - (Number(b.size) || 0));
    // اختيار نسخة PDF الأصلية المناسبة (الأقل من 25 MB إن توفرت)
    const fit = pdfs.find((f) => (Number(f.size) || 0) > 10000 && (Number(f.size) || 0) <= 25 * 1024 * 1024) || pdfs[0];
    if (fit && fit.name) return `https://archive.org/download/${encodeURIComponent(iaIdentifier)}/${encodeURIComponent(fit.name)}`;
    return `https://archive.org/details/${encodeURIComponent(iaIdentifier)}`;
  }

  // ==================== 2. DOAB (Directory of Open Access Books — كتب أكاديمية محكّمة 100%!) ====================
  async function searchDoabBooks(query, opts = {}) {
    const page = Math.max(1, Number(opts.page) || 1);
    const limit = Math.min(20, Number(opts.limit) || 16);
    const offset = (page - 1) * limit;
    const url = `https://directory.doabooks.org/rest/search?query=${encodeURIComponent(query)}&expand=metadata,bitstreams&limit=${limit}&offset=${offset}`;
    const list = await safeGetJson(url, opts.timeoutMs || 11000);
    if (!Array.isArray(list)) return [];
    return list.map((bk) => {
      const md = Array.isArray(bk.metadata) ? bk.metadata : [];
      const getVal = (k) => (md.find((m) => m.key === k) || {}).value || '';
      const getAllVals = (k) => md.filter((m) => m.key === k).map((m) => m.value).filter(Boolean);
      const title = bk.name || getVal('dc.title');
      if (!title) return null;
      const authors = getAllVals('dc.contributor.author').slice(0, 4).join('، ');
      const abs = getVal('dc.description.abstract') || getVal('dc.description');
      const yr = String(getVal('dc.date.issued') || '').slice(0, 4);
      const pub = getVal('publisher.name') || getVal('dc.publisher') || 'DOAB Academic Press';
      const doi = getVal('oapen.identifier.doi').replace(/^https?:\/\/doi\.org\//i, '');
      const handleUrl = bk.handle ? `https://library.oapen.org/handle/${bk.handle}` : (getVal('dc.identifier.uri') || '');
      const pdfBs = Array.isArray(bk.bitstreams) ? bk.bitstreams.find((b) => /pdf/i.test(String(b.mimeType || b.name || ''))) : null;
      const pdfUrl = pdfBs && pdfBs.retrieveLink ? `https://directory.doabooks.org${pdfBs.retrieveLink}` : handleUrl;
      return wrapRec({
        id: `doab-${bk.uuid || bk.id || Date.now()}`,
        kind: 'book',
        isBookCard: true,
        isFullBook: true,
        isPdfLink: Boolean(pdfBs),
        peerReviewed: true,
        isOpenAccess: true,
        googleCategory: pdfBs ? 'pdf' : 'book',
        title, author: authors, year: yr, publisher: pub, doi,
        abstract: abs.slice(0, 450),
        subtitle: abs.slice(0, 220) || `كتاب أكاديمي محكّم مفتوح الوصول — ${pub} (${yr || '—'})`,
        sourceLabel: `DOAB • ${pub}`,
        accessType: 'open_full',
        lang: /[\u0600-\u06FF]/.test(`${title} ${abs}`) ? 'ar' : (getVal('dc.language') || 'en'),
        url: handleUrl || pdfUrl,
        fullTextUrl: pdfUrl,
        body: abs ? `## كتاب أكاديمي محكّم مفتوح الوصول (DOAB)\n- **المؤلفون:** ${authors || '—'}\n- **الناشر / السنة:** ${pub} (${yr || '—'})\n${doi ? `- **DOI:** ${doi}\n` : ''}\n## ملخص الكتاب\n${abs}` : ''
      }, 'doab', 'DOAB');
    }).filter(Boolean);
  }

  // ==================== 3. World Bank Documents & Reports API (كتب وتقارير اقتصادية ومالية PDF عربية وإنجليزية!) ====================
  async function searchWorldBankDocs(query, opts = {}) {
    const page = Math.max(1, Number(opts.page) || 1);
    const rows = Math.min(20, Number(opts.limit) || 16);
    const osIdx = (page - 1) * rows;
    const langClause = opts.lang === 'ar' ? '&lang_exact=Arabic' : (opts.lang === 'en' ? '&lang_exact=English' : '');
    const url = `https://search.worldbank.org/api/v2/wds?format=json&qterm=${encodeURIComponent(query)}&rows=${rows}&os=${osIdx}${langClause}&fl=id,display_title,authr,docdt,pdfurl,txturl,docty,lang,abstracts`;
    const d = await safeGetJson(url, opts.timeoutMs || 11000);
    const docsObj = (d && d.documents && typeof d.documents === 'object') ? d.documents : {};
    return Object.values(docsObj).map((doc) => {
      if (!doc || !doc.display_title) return null;
      const abs = (doc.abstracts && doc.abstracts['cdata!']) ? String(doc.abstracts['cdata!']).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';
      const pdfUrl = doc.pdfurl || '';
      const yr = doc.docdt ? String(doc.docdt).slice(0, 4) : '';
      const isAr = /arabic/i.test(String(doc.lang || '')) || /[\u0600-\u06FF]/.test(`${doc.display_title} ${abs}`);
      return wrapRec({
        id: `wb-${doc.id || Date.now()}`,
        kind: 'book',
        isBookCard: true,
        isPdfLink: Boolean(pdfUrl),
        isOpenAccess: true,
        googleCategory: pdfUrl ? 'pdf' : 'standards',
        title: doc.display_title,
        author: doc.authr || 'البنك الدولي (World Bank)',
        year: yr,
        publisher: 'World Bank Group',
        abstract: abs.slice(0, 450),
        subtitle: abs.slice(0, 220) || `${doc.docty || 'تقرير/كتاب اقتصادي'} • البنك الدولي (${yr || '—'})`,
        sourceLabel: `World Bank • ${doc.docty || 'كتاب/تقرير PDF'}`,
        accessType: 'open_full',
        lang: isAr ? 'ar' : 'en',
        url: pdfUrl || `https://documents.worldbank.org/en/publication/documents-reports/documentdetail/${doc.id}`,
        fullTextUrl: pdfUrl || doc.txturl || '',
        body: abs ? `## كتاب وتقرير رسمي مفتوح (البنك الدولي)\n- **النوع:** ${doc.docty || 'دراسة اقتصادية'} (${yr || '—'})\n- **الرابط المباشر PDF:** ${pdfUrl || '—'}\n\n## الملخص\n${abs}` : ''
      }, 'worldbank', 'World Bank');
    }).filter(Boolean);
  }

  // ==================== 4. Semantic Scholar API (أبحاث محكّمة + OpenAccess PDF + استشهادات) ====================
  async function searchSemanticScholar(query, opts = {}) {
    const page = Math.max(1, Number(opts.page) || 1);
    const limit = Math.min(20, Number(opts.limit) || 16);
    const offset = (page - 1) * limit;
    const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(query)}&limit=${limit}&offset=${offset}&fields=paperId,title,authors,year,venue,abstract,citationCount,isOpenAccess,openAccessPdf,url,externalIds`;
    const d = await safeGetJson(url, opts.timeoutMs || 11000);
    const list = (d && Array.isArray(d.data)) ? d.data : [];
    return list.map((p) => {
      if (!p || !p.title) return null;
      const authors = (p.authors || []).slice(0, 4).map((a) => a.name).filter(Boolean).join('، ');
      const pdfUrl = (p.openAccessPdf && p.openAccessPdf.url) || '';
      const doi = (p.externalIds && p.externalIds.DOI) || '';
      const abs = String(p.abstract || '').trim();
      return wrapRec({
        id: `s2-${p.paperId || Date.now()}`,
        kind: 'paper',
        isPdfLink: Boolean(pdfUrl),
        peerReviewed: true,
        isOpenAccess: Boolean(p.isOpenAccess || pdfUrl),
        googleCategory: pdfUrl ? 'pdf' : 'research',
        title: p.title,
        author: authors,
        year: p.year ? String(p.year) : '',
        journal: p.venue || 'Semantic Scholar',
        publisher: p.venue || 'Semantic Scholar',
        doi,
        citedByCount: Number(p.citationCount) || 0,
        abstract: abs,
        subtitle: abs.slice(0, 220) || `${p.venue || 'ورقة محكّمة'} • ${p.citationCount || 0} استشهاد`,
        sourceLabel: `Semantic Scholar${p.venue ? ` • ${p.venue}` : ''}`,
        accessType: pdfUrl ? 'open_full' : 'metadata',
        lang: /[\u0600-\u06FF]/.test(`${p.title} ${abs}`) ? 'ar' : 'en',
        url: p.url || (doi ? `https://doi.org/${doi}` : ''),
        fullTextUrl: pdfUrl || p.url || '',
        body: abs ? `## ورقة بحثية محكّمة (Semantic Scholar)\n- **المؤلفون:** ${authors || '—'}\n- **السنة:** ${p.year || '—'} • **الاستشهادات:** ${p.citationCount || 0}\n${doi ? `- **DOI:** ${doi}\n` : ''}\n## الملخص العلمي\n${abs}` : ''
      }, 'semanticscholar', 'Semantic Scholar');
    }).filter(Boolean);
  }

  // ==================== 5. HAL Open Archive (رسائل جامعية وكتب وأبحاث كاملة PDF!) ====================
  async function searchHalArchive(query, opts = {}) {
    const page = Math.max(1, Number(opts.page) || 1);
    const rows = Math.min(20, Number(opts.limit) || 16);
    const start = (page - 1) * rows;
    const typeFilter = opts.kind === 'books' ? '&fq=docType_s:(OUV OR COUV OR THESE)' : '';
    const url = `https://api.archives-ouvertes.fr/search/?q=${encodeURIComponent(query)}${typeFilter}&wt=json&rows=${rows}&start=${start}&fl=docid,title_s,authFullName_s,producedDateY_i,abstract_s,uri_s,fileMain_s,docType_s,language_s`;
    const d = await safeGetJson(url, opts.timeoutMs || 11000);
    const docs = (d && d.response && Array.isArray(d.response.docs)) ? d.response.docs : [];
    return docs.map((doc) => {
      const title = Array.isArray(doc.title_s) ? doc.title_s[0] : (doc.title_s || '');
      if (!title) return null;
      const authors = Array.isArray(doc.authFullName_s) ? doc.authFullName_s.slice(0, 4).join('، ') : '';
      const abs = Array.isArray(doc.abstract_s) ? doc.abstract_s[0] : (doc.abstract_s || '');
      const pdfUrl = doc.fileMain_s || '';
      const isBookOrThesis = /^(OUV|COUV|THESE|HDR)$/i.test(String(doc.docType_s || ''));
      return wrapRec({
        id: `hal-${doc.docid || Date.now()}`,
        kind: isBookOrThesis ? 'book' : 'paper',
        isBookCard: isBookOrThesis,
        isPdfLink: Boolean(pdfUrl),
        peerReviewed: true,
        isOpenAccess: Boolean(pdfUrl),
        googleCategory: pdfUrl ? 'pdf' : (isBookOrThesis ? 'book' : 'research'),
        title, author: authors,
        year: doc.producedDateY_i ? String(doc.producedDateY_i) : '',
        publisher: `HAL Open Archive (${doc.docType_s || 'ART'})`,
        abstract: String(abs).slice(0, 450),
        subtitle: String(abs).slice(0, 220) || `${authors} • ${doc.docType_s || 'وثيقة جامعية مفتوحة'}`,
        sourceLabel: `HAL • ${doc.docType_s === 'THESE' ? 'رسالة دكتوراه/ماجستير' : (isBookOrThesis ? 'كتاب أكاديمي' : 'بحث مفتوح')}`,
        accessType: pdfUrl ? 'open_full' : 'metadata',
        lang: /[\u0600-\u06FF]/.test(`${title} ${abs}`) ? 'ar' : ((Array.isArray(doc.language_s) && doc.language_s[0]) || 'en'),
        url: doc.uri_s || pdfUrl,
        fullTextUrl: pdfUrl || doc.uri_s || '',
        body: abs ? `## مرجع أكاديمي مفتوح (HAL)\n- **المؤلفون:** ${authors || '—'} (${doc.producedDateY_i || '—'})\n- **الرابط المباشر PDF:** ${pdfUrl || doc.uri_s || '—'}\n\n## الملخص\n${abs}` : ''
      }, 'hal', 'HAL Archive');
    }).filter(Boolean);
  }

  // ==================== 6. arXiv Economics & Quantitative Finance (أوراق كاملة PDF) ====================
  async function searchArxivEcon(query, opts = {}) {
    const page = Math.max(1, Number(opts.page) || 1);
    const maxR = Math.min(20, Number(opts.limit) || 14);
    const start = (page - 1) * maxR;
    const url = `https://export.arxiv.org/api/query?search_query=(cat:econ.*+OR+cat:q-fin.*)+AND+all:${encodeURIComponent(query)}&start=${start}&max_results=${maxR}&sortBy=relevance`;
    const xml = await safeGetText(url, opts.timeoutMs || 11000);
    if (!xml || !xml.includes('<entry>')) return [];
    const doc = new DOMParser().parseFromString(xml, 'text/xml');
    return Array.from(doc.querySelectorAll('entry')).map((en) => {
      const title = (en.querySelector('title') && en.querySelector('title').textContent || '').replace(/\s+/g, ' ').trim();
      const abs = (en.querySelector('summary') && en.querySelector('summary').textContent || '').replace(/\s+/g, ' ').trim();
      const idUrl = (en.querySelector('id') && en.querySelector('id').textContent || '').trim();
      const pub = (en.querySelector('published') && en.querySelector('published').textContent || '').slice(0, 4);
      const authors = Array.from(en.querySelectorAll('author > name')).slice(0, 4).map((a) => a.textContent.trim()).join('، ');
      const pdfUrl = idUrl ? idUrl.replace('/abs/', '/pdf/') + '.pdf' : '';
      return wrapRec({
        id: `arxiv-${idUrl.split('/').pop().replace(/[^a-z0-9]/gi, '_')}`,
        kind: 'paper',
        isPdfLink: Boolean(pdfUrl),
        peerReviewed: false,
        isOpenAccess: true,
        googleCategory: 'pdf',
        title, author: authors, year: pub,
        publisher: 'arXiv (Economics & Quantitative Finance)',
        abstract: abs,
        subtitle: abs.slice(0, 220),
        sourceLabel: 'arXiv Econ/q-fin • PDF كامل',
        accessType: 'open_full',
        lang: 'en',
        url: idUrl,
        fullTextUrl: pdfUrl,
        body: `## ورقة بحثية مفتوحة (arXiv Economics & Finance)\n- **المؤلفون:** ${authors || '—'} (${pub || '—'})\n- **رابط PDF المباشر:** ${pdfUrl}\n\n## الملخص العلمي\n${abs}`
      }, 'arxiv', 'arXiv');
    }).filter(Boolean);
  }

  // ==================== 7. OpenAIRE Open Research (بوابة الأبحاث والكتب الأوروبية المفتوحة) ====================
  async function searchOpenAire(query, opts = {}) {
    const page = Math.max(1, Number(opts.page) || 1);
    const size = Math.min(20, Number(opts.limit) || 14);
    const url = `https://api.openaire.eu/search/publications?keywords=${encodeURIComponent(query)}&format=json&size=${size}&page=${page}&openAccess=true`;
    const d = await safeGetJson(url, opts.timeoutMs || 11000);
    const res = (d && d.response && d.response.results && Array.isArray(d.response.results.result)) ? d.response.results.result : [];
    return res.map((r) => {
      const entity = r && r.metadata && r.metadata['oaf:entity'] && r.metadata['oaf:entity']['oaf:result'];
      if (!entity) return null;
      const tObj = Array.isArray(entity.title) ? entity.title[0] : entity.title;
      const title = (tObj && tObj.$) || (typeof tObj === 'string' ? tObj : '');
      if (!title) return null;
      const creators = Array.isArray(entity.creator) ? entity.creator : (entity.creator ? [entity.creator] : []);
      const authors = creators.slice(0, 4).map((c) => (c && c.$) || c).filter(Boolean).join('، ');
      const descObj = Array.isArray(entity.description) ? entity.description[0] : entity.description;
      const abs = String((descObj && descObj.$) || (typeof descObj === 'string' ? descObj : '')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const yr = String((entity.dateofacceptance && entity.dateofacceptance.$) || '').slice(0, 4);
      const inst = Array.isArray(entity.children && entity.children.instance) ? entity.children.instance[0] : (entity.children && entity.children.instance);
      const webRes = inst && inst.webresource ? (Array.isArray(inst.webresource) ? inst.webresource[0] : inst.webresource) : null;
      const link = (webRes && webRes.url && webRes.url.$) || '';
      const isBook = /book|monograph|thesis/i.test(String((entity.resulttype && entity.resulttype['@classname']) || title));
      return wrapRec({
        id: `oaire-${String((r.header && r.header['dri:objIdentifier'] && r.header['dri:objIdentifier'].$) || Date.now()).replace(/[^a-z0-9]/gi, '_')}`,
        kind: isBook ? 'book' : 'paper',
        isBookCard: isBook,
        isPdfLink: /\.pdf(\?|$)/i.test(link),
        peerReviewed: true,
        isOpenAccess: true,
        googleCategory: /\.pdf(\?|$)/i.test(link) ? 'pdf' : (isBook ? 'book' : 'research'),
        title, author: authors, year: yr,
        publisher: (entity.publisher && entity.publisher.$) || 'OpenAIRE',
        abstract: abs.slice(0, 450),
        subtitle: abs.slice(0, 220) || `OpenAIRE Open Research (${yr || '—'})`,
        sourceLabel: 'OpenAIRE • وصول مفتوح',
        accessType: 'open_full',
        lang: /[\u0600-\u06FF]/.test(`${title} ${abs}`) ? 'ar' : 'en',
        url: link,
        fullTextUrl: link,
        body: abs ? `## منشور علمي مفتوح (OpenAIRE)\n- **المؤلفون:** ${authors || '—'} (${yr || '—'})\n\n## الملخص\n${abs}` : ''
      }, 'openaire', 'OpenAIRE');
    }).filter(Boolean);
  }

  // ==================== 8. Wikisource Arabic (كتب ونصوص عربية كاملة مفتوحة) ====================
  async function searchWikisourceAr(query, opts = {}) {
    const page = Math.max(1, Number(opts.page) || 1);
    const limit = Math.min(12, Number(opts.limit) || 10);
    const offset = (page - 1) * limit;
    const url = `https://ar.wikisource.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=${limit}&sroffset=${offset}&format=json&origin=*`;
    const d = await safeGetJson(url, opts.timeoutMs || 10000);
    const hits = (d && d.query && Array.isArray(d.query.search)) ? d.query.search : [];
    return hits.filter((h) => Number(h.wordcount || 0) >= 350).map((h) => {
      const snip = String(h.snippet || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      return wrapRec({
        id: `ws-ar-${h.pageid}`,
        wsPageId: h.pageid,
        kind: 'book',
        isBookCard: true,
        isOpenAccess: true,
        googleCategory: 'book',
        title: h.title,
        author: 'ويكي مصدر العربية',
        publisher: 'Wikisource AR',
        abstract: snip,
        subtitle: `${snip} (${h.wordcount} كلمة عربية كاملة)`,
        sourceLabel: `ويكي مصدر • ${h.wordcount} كلمة`,
        accessType: 'open_full',
        lang: 'ar',
        url: `https://ar.wikisource.org/?curid=${h.pageid}`,
        fullTextUrl: `https://ar.wikisource.org/?curid=${h.pageid}`,
        body: ''
      }, 'wikisource_ar', 'ويكي مصدر');
    }).filter(Boolean);
  }

  async function fetchWikisourceFullText(pageid) {
    const d = await safeGetJson(`https://ar.wikisource.org/w/api.php?action=query&prop=extracts|info&inprop=url&explaintext=1&pageids=${encodeURIComponent(pageid)}&format=json&origin=*`, 11000);
    const p = d && d.query && d.query.pages && d.query.pages[String(pageid)];
    if (!p || !p.extract || p.extract.length < 300) throw new Error('النص غير متاح.');
    return window.GoldCore.cleanImportedText(p.extract);
  }

  return {
    ENGINE_CATALOG,
    STRICT_NOISE_RE,
    isCleanAcademic,
    searchInternetArchive,
    resolveArchiveDirectPdf,
    searchDoabBooks,
    searchWorldBankDocs,
    searchSemanticScholar,
    searchHalArchive,
    searchArxivEcon,
    searchOpenAire,
    searchWikisourceAr,
    fetchWikisourceFullText
  };
})();
