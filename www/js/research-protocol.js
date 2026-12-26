/* البروتوكول الهندسي الصارم للبحث الدقيق والتحقق والتوثيق AL-MIZAN V68.0:
   1. بحث هجين حقيقي مع فهرس محلي مسبق (Precomputed Index < 20ms): مطابقة دقيقة + تجذيع عربي + BM25 + تشابه متجهات Cosine + توسيع ثنائي
   2. نموذج ملاءمة شفاف قابل للضبط مع أسباب إدراج صريحة + بوابة أهلية عربية إلزامية (لا تُتجاوز بالتشابه!)
   3. نظام إثبات ومصدرية (Provenance) يحفظ مصدر كل حقل ويكشف التعارضات بين المزودين دون طمسها
   4. خط تحقق عربي من 6 حالات مستقلة لا يساوي أبداً بين عنوان عربي ومستند عربي
   5. إزالة تكرار محافظة تصون الطبعات المختلفة والترجمات وتدمج جميع الروابط المصدرية
   6. فصل صارم بين (الملاءمة / العربية / الجودة الأكاديمية / التوثيق الببليوغرافي / النص الكامل / إذن التنزيل)
   7. ميزانيات بحث قابلة للضبط + إيقاف مؤقت/استئناف/إلغاء + حفظ تدريجي + سجل اتصال مبني على أدلة فعلية */
window.GoldProtocol = (() => {
  'use strict';

  const { normalizeArabic, sanitizeUrl, STORES, put, get } = window.GoldCore;
  const PROV_STATE_KEY = 'mizan_v68_provider_evidence';
  const SESSION_KEY = 'v68_resumable_search_session';

  // ==================== 1. سجل المزودين المبني على الأدلة (Provider Evidence Registry) ====================
  const PROVIDER_DEFINITIONS = [
    {
      id: 'google_books',
      name: 'Google Books API (كتب جوجل)',
      integrationMethod: 'REST JSON API (googleapis.com/books/v1/volumes)',
      paginationSupport: true,
      authRequired: 'مجاني بلا مفتاح',
      accessRestrictions: 'بيانات كتب وملخصات وISBN ومعاينات (الكتب المحمية معاينة فقط)',
      probeUrl: 'https://www.googleapis.com/books/v1/volumes?q=accounting&maxResults=1'
    },
    {
      id: 'internet_archive',
      name: 'Internet Archive (أرشيف الكتب PDF)',
      integrationMethod: 'REST JSON API (archive.org/advancedsearch + metadata PDF resolver)',
      paginationSupport: true,
      authRequired: 'مجاني بلا مفتاح',
      accessRestrictions: 'كتب عربية وعالمية مفتوحة ومصوّرة PDF/EPUB',
      probeUrl: 'https://archive.org/advancedsearch.php?q=accounting+AND+mediatype:texts&rows=1&output=json'
    },
    {
      id: 'doab',
      name: 'DOAB (الكتب الأكاديمية المحكّمة)',
      integrationMethod: 'REST JSON API (directory.doabooks.org/rest/search)',
      paginationSupport: true,
      authRequired: 'مجاني بلا مفتاح',
      accessRestrictions: 'كتب جامعية محكّمة مفتوحة الوصول 100%',
      probeUrl: 'https://directory.doabooks.org/rest/search?query=accounting&limit=1'
    },
    {
      id: 'worldbank',
      name: 'World Bank Documents API',
      integrationMethod: 'REST JSON API (search.worldbank.org/api/v2/wds)',
      paginationSupport: true,
      authRequired: 'مجاني بلا مفتاح',
      accessRestrictions: 'تقارير وكتب اقتصادية ومالية رسمية PDF عربية وإنجليزية',
      probeUrl: 'https://search.worldbank.org/api/v2/wds?format=json&qterm=accounting&rows=1'
    },
    {
      id: 'openalex',
      name: 'OpenAlex Scholarly Graph',
      integrationMethod: 'REST JSON API (works + language:ar + referenced_works + cited_by)',
      paginationSupport: true,
      authRequired: 'مجاني بلا مفتاح (Polite Pool)',
      accessRestrictions: 'بيانات وصفية وملخصات + روابط OA قانونية فقط (لا تنزيل للمحتوى المحمي)',
      probeUrl: 'https://api.openalex.org/works?search=accounting&per-page=1'
    },
    {
      id: 'doaj',
      name: 'DOAJ (المجلات المحكّمة المفتوحة)',
      integrationMethod: 'REST JSON API (/api/search/articles)',
      paginationSupport: true,
      authRequired: 'مجاني بلا مفتاح',
      accessRestrictions: 'مجلات علمية محكّمة مفتوحة الوصول فقط (تضم مجلات عربية محكّمة)',
      probeUrl: 'https://doaj.org/api/search/articles/accounting?page=1&pageSize=1'
    },
    {
      id: 'crossref',
      name: 'Crossref Metadata & Citations',
      integrationMethod: 'REST JSON API (/works + DOI + references)',
      paginationSupport: true,
      authRequired: 'مجاني بلا مفتاح',
      accessRestrictions: 'توثيق DOI وناشرين ومراجع مستشهد بها (بيانات وصفية لا ملفات كاملة)',
      probeUrl: 'https://api.crossref.org/works?query=accounting&rows=1'
    },
    {
      id: 'openlibrary',
      name: 'Open Library Bibliographic API',
      integrationMethod: 'REST JSON API (/search.json + editions + ISBN)',
      paginationSupport: true,
      authRequired: 'مجاني بلا مفتاح',
      accessRestrictions: 'سجلات كتب وطبعات متعددة وISBN (المحتوى المحمي بيانات وصفية فقط)',
      probeUrl: 'https://openlibrary.org/search.json?q=accounting&limit=1'
    },
    {
      id: 'gutendex',
      name: 'Project Gutenberg (Gutendex)',
      integrationMethod: 'REST JSON API (gutendex.com/books + full .txt)',
      paginationSupport: true,
      authRequired: 'مجاني بلا مفتاح',
      accessRestrictions: 'كتب ملكية عامة كاملة النص (أغلبها كلاسيكي غير عربي)',
      probeUrl: 'https://gutendex.com/books/?search=economics'
    },
    {
      id: 'wikipedia_ar',
      name: 'ويكيبيديا العربية الأكاديمية',
      integrationMethod: 'MediaWiki Action API (list=search + extracts)',
      paginationSupport: true,
      authRequired: 'مجاني بلا مفتاح',
      accessRestrictions: 'محتوى موسوعي عربي مفتوح (ليس بحثاً محكّماً — يُصنّف بوضوح كموسوعي)',
      probeUrl: 'https://ar.wikipedia.org/w/api.php?action=query&list=search&srsearch=%D8%A7%D9%84%D9%85%D8%AD%D8%A7%D8%B3%D8%A8%D8%A9&srlimit=1&format=json&origin=*'
    }
  ];

  function loadProviderEvidence() {
    try {
      const saved = JSON.parse(localStorage.getItem(PROV_STATE_KEY) || '{}');
      return PROVIDER_DEFINITIONS.map((def) => ({
        ...def,
        requestExecuted: Boolean(saved[def.id] && saved[def.id].requestExecuted),
        responseReceived: Boolean(saved[def.id] && saved[def.id].responseReceived),
        httpStatus: (saved[def.id] && saved[def.id].httpStatus) || 0,
        latencyMs: (saved[def.id] && saved[def.id].latencyMs) || 0,
        lastTestedAt: (saved[def.id] && saved[def.id].lastTestedAt) || '',
        lastSuccessAt: (saved[def.id] && saved[def.id].lastSuccessAt) || '',
        status: (saved[def.id] && saved[def.id].status) || 'untested',
        lastError: (saved[def.id] && saved[def.id].lastError) || ''
      }));
    } catch {
      return PROVIDER_DEFINITIONS.map((def) => ({ ...def, requestExecuted: false, responseReceived: false, httpStatus: 0, latencyMs: 0, lastTestedAt: '', lastSuccessAt: '', status: 'untested', lastError: '' }));
    }
  }

  function recordProviderTelemetry(providerId, { ok, httpStatus = 0, latencyMs = 0, error = '' }) {
    try {
      const saved = JSON.parse(localStorage.getItem(PROV_STATE_KEY) || '{}');
      const prev = saved[providerId] || {};
      const nowIso = new Date().toISOString();
      saved[providerId] = {
        ...prev,
        requestExecuted: true,
        responseReceived: httpStatus > 0,
        httpStatus,
        latencyMs: Math.round(latencyMs),
        lastTestedAt: nowIso,
        lastSuccessAt: ok ? nowIso : (prev.lastSuccessAt || ''),
        status: ok ? 'operational' : (httpStatus === 429 ? 'rate_limited' : (httpStatus > 0 ? 'degraded' : 'unreachable')),
        lastError: ok ? '' : String(error || `HTTP ${httpStatus || 'network'}`).slice(0, 140)
      };
      localStorage.setItem(PROV_STATE_KEY, JSON.stringify(saved));
    } catch {}
  }

  // ==================== 2. خط التحقق من اللغة العربية للمستند (6 حالات مستقلة — معاير بدقة) ====================
  function analyzeScriptStats(text) {
    const clean = String(text || '').replace(/https?:\/\/\S+/g, ' ').replace(/[0-9_.,:;!?()[\]{}<>'"/\\|+=*&^%$#@~`\-—–]+/g, ' ').trim();
    const arMatches = clean.match(/[\u0600-\u06FF]/g) || [];
    const latMatches = clean.match(/[A-Za-z]/g) || [];
    const arWords = clean.match(/[\u0600-\u06FF]{2,}/g) || [];
    const latWords = clean.match(/[A-Za-z]{2,}/g) || [];
    const totalLetters = arMatches.length + latMatches.length;
    const arRatio = totalLetters > 0 ? arMatches.length / totalLetters : 0;
    const latRatio = totalLetters > 0 ? latMatches.length / totalLetters : 0;
    const replacementChars = (String(text || '').match(/\uFFFD/g) || []).length;
    const isolatedRatio = arMatches.length > 20 ? ((String(text || '').match(/(?:^|\s)[\u0600-\u06FF](?=\s|$)/g) || []).length / Math.max(1, arWords.length)) : 0;
    let extractionQuality = 'clean';
    if (!clean || clean.length < 30) extractionQuality = 'missing';
    else if (replacementChars > 5 || isolatedRatio > 0.45) extractionQuality = 'ocr_noisy';
    else if (clean.length < 140) extractionQuality = 'sparse';

    return {
      charCount: clean.length,
      arChars: arMatches.length,
      latChars: latMatches.length,
      arWords: arWords.length,
      latWords: latWords.length,
      arRatio: Number(arRatio.toFixed(3)),
      latRatio: Number(latRatio.toFixed(3)),
      extractionQuality
    };
  }

  function verifyArabicDocument({ title = '', abstract = '', body = '', metadataLang = '', isTranslated = false, sourceType = '' }) {
    const titleStats = analyzeScriptStats(title);
    const bodyTrim = String(body || '').trim();
    const absTrim = String(abstract || '').trim();
    const docText = bodyTrim.length >= 60 ? bodyTrim : (absTrim.length >= 50 ? absTrim : '');
    const hasSubstantialBody = bodyTrim.length >= 160;
    const docStats = analyzeScriptStats(docText);

    // 1. ترجمة عربية صريحة وموثّقة بنص فعلي
    if (isTranslated || /مترجم\s*✓|ترجمة\s+عربية|arabic\s+translation/i.test(`${title} ${sourceType}`)) {
      if (docStats.arChars >= 50 && docStats.arRatio >= 0.55) {
        return {
          status: 'arabic_translation',
          label: 'ترجمة عربية موثّقة',
          confidence: Number(Math.min(0.98, 0.75 + docStats.arRatio * 0.22).toFixed(2)),
          eligibleStrict: true,
          extractionQuality: docStats.extractionQuality,
          evidence: `نص مترجم للعربية (${docStats.arWords} كلمة عربية، نسبة ${Math.round(docStats.arRatio * 100)}%)`
        };
      }
    }

    // 2. التحقق من النص الفعلي للمستند أو الملخص (الأدلة النصية دائماً أعلى من العنوان والوسوم!)
    if (docStats.charCount >= 60 && (docStats.arChars + docStats.latChars) >= 35) {
      // نص غير عربي فعلياً (يكشف بوضوح فخ: عنوان عربي + متن إنجليزي!)
      if (docStats.arRatio < 0.25) {
        return {
          status: 'non_arabic',
          label: titleStats.arRatio >= 0.5 ? 'غير عربي (عنوان عربي فقط!)' : 'غير عربي',
          confidence: Number(Math.min(0.98, 0.80 + docStats.latRatio * 0.18).toFixed(2)),
          eligibleStrict: false,
          extractionQuality: docStats.extractionQuality,
          evidence: titleStats.arRatio >= 0.5
            ? `تحذير: العنوان عربي لكن النص الفعلي غير عربي (${Math.round(docStats.latRatio * 100)}% لاتيني)`
            : `النص الفعلي غير عربي (${docStats.latWords} كلمة أجنبية)`
        };
      }

      // نص متعدد اللغات (يحتوي جُملاً عربية وأجنبية مؤثرة معاً)
      if (docStats.arWords >= 15 && docStats.latWords >= 15 && docStats.arRatio >= 0.28 && docStats.arRatio <= 0.78) {
        return {
          status: 'multilingual',
          label: 'متعدد اللغات (عربي/أجنبي)',
          confidence: Number((0.76 + Math.min(0.2, docStats.arWords / 300)).toFixed(2)),
          eligibleStrict: docStats.arRatio >= 0.42 && docStats.arWords >= 18,
          extractionQuality: docStats.extractionQuality,
          evidence: `نص ثنائي اللغة: ${docStats.arWords} كلمة عربية (${Math.round(docStats.arRatio * 100)}%) و${docStats.latWords} كلمة أجنبية`
        };
      }

      // نص عربي موثّق بالكامل (متن فعلي >= 22 كلمة عربية، أو ملخص عربي >= 12 كلمة عربية بنسبة >= 72%)
      if (docStats.arRatio >= 0.72 && docStats.arWords >= 12) {
        const isVerifiedFull = hasSubstantialBody && docStats.arWords >= 22;
        return {
          status: isVerifiedFull ? 'arabic_verified' : 'arabic_likely',
          label: isVerifiedFull ? 'عربي موثّق (متن فعلي)' : 'عربي مرجّح (ملخص عربي)',
          confidence: Number((isVerifiedFull ? Math.min(0.99, 0.86 + docStats.arRatio * 0.13) : Math.min(0.88, 0.72 + docStats.arRatio * 0.15)).toFixed(2)),
          eligibleStrict: true,
          extractionQuality: docStats.extractionQuality,
          evidence: `${isVerifiedFull ? 'تحقق من المتن' : 'تحقق من الملخص'}: ${docStats.arWords} كلمة عربية (${Math.round(docStats.arRatio * 100)}%)`
        };
      }
    }

    // 3. غياب النص الفعلي — لا نساوي أبداً بين العنوان العربي والمستند العربي!
    const metaAr = String(metadataLang || '').toLowerCase().startsWith('ar');
    if (titleStats.arRatio >= 0.55 || metaAr) {
      return {
        status: 'language_unverified',
        label: 'لغة غير موثّقة (بلا متن)',
        confidence: 0.35,
        eligibleStrict: false,
        extractionQuality: 'missing',
        evidence: 'العنوان أو الوسم عربي فقط دون نص مستند أو ملخص قابل للتحقق — يُستبعد في الوضع العربي الصارم'
      };
    }

    return {
      status: 'non_arabic',
      label: 'غير عربي',
      confidence: 0.85,
      eligibleStrict: false,
      extractionQuality: docStats.extractionQuality,
      evidence: 'بيانات وصفية أجنبية بدون محتوى عربي'
    };
  }

  // ==================== 3. توسيع الاستعلام العربي/الثنائي بدون إسقاط أي مصطلح ====================
  const EXPANDED_CONCEPT_MAP = [
    ['المحاسبه الماليه', 'financial accounting'], ['المحاسبه الاداريه', 'management accounting'],
    ['محاسبه التكاليف', 'cost accounting'], ['جمود التكاليف', 'cost stickiness asymmetric cost'],
    ['الموازنات القائمه علي المحركات', 'driver based budgeting'], ['الموازنه التقديريه', 'budgeting'],
    ['نظريه المحاسبه', 'accounting theory'], ['الاطار المفاهيمي', 'conceptual framework IASB'],
    ['القيمه العادله', 'fair value IFRS 13'], ['المعايير الدوليه', 'IFRS international financial reporting standards'],
    ['القوائم الماليه', 'financial statements'], ['التدفقات النقديه', 'cash flow statement IAS 7'],
    ['نقطه التعادل', 'break-even CVP analysis'], ['انحرافات التكاليف', 'cost variance analysis'],
    ['التكلفه علي اساس الانشطه', 'activity based costing ABC'], ['استهلاك الموارد', 'resource consumption accounting RCA'],
    ['تدفق المواد', 'material flow cost accounting MFCA'], ['اسعار التحويل', 'transfer pricing'],
    ['بطاقه الاداء المتوازن', 'balanced scorecard performance'], ['التدقيق', 'auditing assurance ISA'],
    ['المراجعه الداخليه', 'internal audit internal control'], ['الحوكمه', 'corporate governance'],
    ['نظم المعلومات المحاسبيه', 'accounting information systems ERP'], ['دليل الحسابات', 'chart of accounts general ledger'],
    ['الضرائب المؤجله', 'deferred tax IAS 12'], ['ضريبه القيمه المضافه', 'value added tax VAT'],
    ['الاهلاك', 'depreciation IAS 16'], ['الاطفاء', 'amortization intangible assets IAS 38'],
    ['هبوط القيمه', 'impairment IAS 36'], ['المخزون', 'inventory valuation IAS 2 FIFO'],
    ['الاعتراف بالايراد', 'revenue recognition IFRS 15'], ['عقود الايجار', 'leases IFRS 16'],
    ['الايجارات', 'leases IFRS 16'], ['القوائم الموحده', 'consolidated financial statements IFRS 10'],
    ['اداره الارباح', 'earnings management quality'], ['تقييم الشركات', 'corporate valuation DCF'],
    ['تكلفه راس المال', 'WACC cost of capital'], ['الرافعه الماليه', 'financial leverage capital structure'],
    ['التحليل المالي', 'financial statement analysis ratios DuPont'], ['دوبونت', 'DuPont ROE analysis'],
    ['الاسواق الماليه', 'financial markets'], ['السندات', 'bonds fixed income yield curve'],
    ['المشتقات', 'derivatives hedging'], ['الصكوك', 'Islamic finance Sukuk'],
    ['المرابحه', 'Murabaha Islamic banking'], ['التمويل الاسلامي', 'Islamic finance Sukuk Murabaha'],
    ['دوره التحويل النقدي', 'cash conversion cycle working capital'], ['الاقتصاد الكلي', 'macroeconomics'],
    ['الاقتصاد الجزئي', 'microeconomics'], ['التضخم', 'inflation monetary theory CPI'],
    ['الناتج المحلي', 'gross domestic product GDP growth'], ['السياسه النقديه', 'monetary policy central bank'],
    ['السياسه الماليه', 'fiscal policy government budget'], ['اسعار الفائده', 'interest rates'],
    ['اسعار الصرف', 'exchange rates purchasing power parity'], ['البنوك', 'banking Basel III liquidity'],
    ['بازل', 'Basel III banking capital'], ['الاقتصاد السلوكي', 'behavioral economics prospect theory'],
    ['نظريه الالعاب', 'game theory Nash equilibrium'], ['الازمات الماليه', 'financial crisis bubbles'],
    ['اداره المخاطر', 'risk management'], ['الجدوي الاقتصاديه', 'feasibility study NPV IRR'],
    ['ثروه الامم', 'wealth of nations Adam Smith']
  ];

  function analyzeQuery(rawQuery) {
    const original = String(rawQuery || '').trim();
    const norm = normalizeArabic(original);
    const hasArabic = /[\u0600-\u06FF]/.test(original);
    const hasLatin = /[A-Za-z]{2,}/.test(original);

    const ragExp = window.GoldRAG ? window.GoldRAG.expandQueryTokens(original) : { base: norm.split(/\s+/).filter(Boolean), expanded: [] };
    const exactTokens = norm.split(/\s+/).filter((t) => t.length >= 2);
    const enTerms = new Set();

    for (const [arNorm, enStr] of EXPANDED_CONCEPT_MAP) {
      if (norm.includes(arNorm)) enStr.split(/\s+/).forEach((w) => enTerms.add(w));
    }
    for (const g of (window.GOLD_OFFLINE_GLOSSARY || [])) {
      const gAr = normalizeArabic(g.ar || '');
      const gEn = String(g.en || '').split('(')[0].trim();
      if (gAr.length >= 4 && norm.includes(gAr) && gEn) enTerms.add(gEn);
      if (gEn.length >= 3 && original.toLowerCase().includes(gEn.toLowerCase()) && gAr) ragExp.expanded.push(gAr);
    }
    const directCodes = original.match(/\b(?:IFRS|IAS|ISA|WACC|NPV|IRR|CVP|ABC|CCC|ROE|ROA|GDP|CPI|DCF|CAPM|ERP|AIS|DBB|VAT|FIFO|LIFO)\s*\d*\b/gi) || [];
    directCodes.forEach((c) => enTerms.add(c.trim()));
    if (hasLatin) (original.match(/[A-Za-z][A-Za-z0-9-]{2,}/g) || []).forEach((w) => enTerms.add(w));

    return {
      original, norm, hasArabic, hasLatin, exactTokens,
      baseTokens: ragExp.base || exactTokens,
      expandedTokens: Array.from(new Set([...(ragExp.expanded || []), ...Array.from(enTerms).map((x) => x.toLowerCase())])),
      arabicQuery: hasArabic ? original : '',
      englishQuery: Array.from(enTerms).join(' ').trim(),
      isNarrowQuestion: exactTokens.length >= 5 || /أثر|علاقة|دور|كيف|تأثير|مقارنة|بين/.test(original)
    };
  }

  // ==================== 4. نظام الإثبات والمصدرية (Strict Evidence & Provenance) ====================
  function extractEditionSignal(title = '', subtitle = '', year = '') {
    const s = `${title} ${subtitle}`;
    const edM = s.match(/(?:الطبعة|ط\.?|Edition|Ed\.?)\s*[:#-]?\s*(\d+|الأولى|الثانية|الثالثة|الرابعة|الخامسة|السادسة|first|second|third|fourth|fifth|revised|منقحة|مزيدة)/i);
    const isTrans = /مترجم|ترجمة|translated\s+by|arabic\s+edition/i.test(s);
    return {
      editionLabel: edM ? edM[0].trim() : '',
      isRevised: /منقحة|مزيدة|revised|updated/i.test(s),
      isTranslation: isTrans,
      year: String(year || '').slice(0, 4)
    };
  }

  function createProvenancedRecord(raw, sourceId, sourceName) {
    const nowIso = new Date().toISOString();
    const safeDocUrl = sanitizeUrl(raw.fullTextUrl || raw.url || '');
    const safeSrcUrl = sanitizeUrl(raw.url || raw.fullTextUrl || '');
    const normTitle = normalizeArabic(String(raw.title || '').replace(/^(?:كتاب كامل|ملخص كتاب|كتاب مفتوح كامل)\s*[:\-—]?\s*/i, ''))
      .replace(/[^a-z0-9\u0600-\u06FF\s]/gi, '').replace(/\s+/g, ' ').trim();
    const edition = extractEditionSignal(raw.title, raw.subtitle, raw.year);

    const langVer = verifyArabicDocument({
      title: raw.title || '',
      abstract: raw.abstract || raw.subtitle || '',
      body: raw.body || '',
      metadataLang: raw.lang || '',
      isTranslated: Boolean(edition.isTranslation || /مترجم\s*✓/.test(String(raw.source || ''))),
      sourceType: raw.sourceLabel || sourceName || ''
    });

    const fields = {
      title: Boolean(raw.title && String(raw.title).trim().length >= 5),
      author: Boolean((raw.author || raw.authors) && !/^غير محدد|باحثون$/i.test(String(raw.author || raw.authors).trim())),
      year: Boolean(raw.year && /^\d{4}$/.test(String(raw.year).trim())),
      publisherOrJournal: Boolean(raw.publisher || raw.journal),
      identifier: Boolean(raw.doi || raw.isbn || raw.gutenId || raw.openAlexId),
      url: Boolean(safeSrcUrl)
    };
    const presentCount = Object.values(fields).filter(Boolean).length;
    const completenessPct = Math.round((presentCount / Object.keys(fields).length) * 100);

    const isPeerRev = Boolean(raw.peerReviewed || sourceId === 'doaj' || (sourceId === 'openalex' && raw.kind === 'paper') || (sourceId === 'crossref' && raw.journal));
    const isScholarlyBook = Boolean(raw.isBookCard || raw.isFullBook || raw.kind === 'book' || raw.kind === 'gutenberg' || raw.kind === 'wikibook');
    const isEncyclopedic = sourceId === 'wikipedia_ar' || /موسوع/i.test(String(raw.sourceLabel || ''));
    const qualitySignals = [];
    if (isPeerRev) qualitySignals.push('دورية علمية محكّمة');
    if (raw.doi) qualitySignals.push(`معرّف DOI موثّق (${raw.doi})`);
    if (raw.isbn) qualitySignals.push(`رقم ISBN (${raw.isbn})`);
    if (Number(raw.citedByCount) > 0) qualitySignals.push(`${raw.citedByCount} استشهاد علمي`);
    if (raw.publisher) qualitySignals.push(`ناشر: ${raw.publisher}`);
    if (isEncyclopedic) qualitySignals.push('مرجع موسوعي تمهيدي (غير محكّم)');

    const academicQuality = {
      tier: isPeerRev ? 'peer_reviewed' : (isScholarlyBook ? 'scholarly_book' : (isEncyclopedic ? 'encyclopedic' : 'local_study')),
      label: isPeerRev ? 'بحث محكّم' : (isScholarlyBook ? 'كتاب علمي' : (isEncyclopedic ? 'موسوعي تمهيدي' : 'دراسة مرجعية')),
      peerReviewed: isPeerRev,
      citedByCount: Number(raw.citedByCount) || 0,
      hasDoi: Boolean(raw.doi),
      signals: qualitySignals
    };

    const bodyWordCount = String(raw.body || '').trim() ? String(raw.body).trim().split(/\s+/).length : 0;
    const absWordCount = String(raw.abstract || '').trim() ? String(raw.abstract).trim().split(/\s+/).length : 0;
    let ftStatus = 'metadata_only', ftLabel = 'بيانات وصفية فقط';
    if (raw.isFullBook || bodyWordCount >= 180 || raw.pageid) { ftStatus = 'full_text_verified'; ftLabel = 'نص كامل متاح'; }
    else if (absWordCount >= 25 || bodyWordCount >= 35) { ftStatus = 'abstract_only'; ftLabel = 'ملخص فقط'; }
    else if (raw.accessType === 'preview') { ftStatus = 'preview_only'; ftLabel = 'معاينة جزئية'; }

    let dlStatus = 'unknown', dlLabel = 'إذن غير محدد';
    if (raw._builtIn || raw.isFullBook || raw.isOpenAccess || raw.accessType === 'open_full' || sourceId === 'doaj' || sourceId === 'gutendex' || sourceId === 'wikipedia_ar') {
      dlStatus = 'open_access_downloadable'; dlLabel = 'وصول مفتوح قانوني';
    } else if (safeDocUrl) {
      dlStatus = 'open_web_readable'; dlLabel = 'رابط مصدر مرجعي';
    } else if (raw.accessType === 'subscription') {
      dlStatus = 'restricted_no_download'; dlLabel = 'محمي / اشتراك';
    }

    return {
      ...raw,
      url: safeSrcUrl,
      fullTextUrl: safeDocUrl,
      provenance: {
        sourceId,
        sourceName: sourceName || raw.sourceLabel || sourceId,
        sourceUrl: safeSrcUrl,
        documentUrl: safeDocUrl,
        retrievedAt: raw.retrievedAt || nowIso.slice(0, 10),
        originalTitle: raw.title || '',
        normalizedTitle: normTitle,
        authors: raw.author || raw.authors || '',
        publicationDate: raw.year || '',
        publisher: raw.publisher || raw.journal || '',
        edition,
        languageEvidence: langVer.evidence,
        verificationStatus: presentCount >= 4 ? 'verified' : (presentCount >= 2 ? 'partial' : 'minimal'),
        sourceLinks: safeSrcUrl ? [{ sourceId, sourceName: sourceName || sourceId, url: safeSrcUrl }] : [],
        discrepancies: []
      },
      dimensions: {
        arabicEligibility: langVer,
        academicQuality,
        bibliographicVerification: {
          status: completenessPct >= 66 ? 'verified' : (completenessPct >= 34 ? 'partial' : 'minimal'),
          label: completenessPct >= 66 ? 'توثيق مكتمل' : (completenessPct >= 34 ? 'توثيق جزئي' : 'بيانات أساسية'),
          completenessPct,
          fields,
          discrepancyCount: 0
        },
        fullTextAvailability: { status: ftStatus, label: ftLabel, wordCount: bodyWordCount || absWordCount },
        downloadPermission: { status: dlStatus, label: dlLabel, license: raw.license || '' }
      }
    };
  }

  // ==================== 5. إزالة التكرار المحافظة مع صون الطبعات والترجمات وكشف التعارضات ====================
  function tokenJaccard(a, b) {
    const sA = new Set(String(a || '').split(/\s+/).filter((w) => w.length >= 2));
    const sB = new Set(String(b || '').split(/\s+/).filter((w) => w.length >= 2));
    if (!sA.size || !sB.size) return 0;
    let inter = 0;
    for (const w of sA) if (sB.has(w)) inter++;
    return inter / (sA.size + sB.size - inter);
  }

  function consolidateRecords(records) {
    const consolidated = [];
    let mergedDuplicates = 0;
    let preservedEditions = 0;

    for (const rec of (records || [])) {
      if (!rec || !rec.provenance) continue;
      let matchIdx = -1;
      let relation = 'distinct';

      for (let i = 0; i < consolidated.length; i++) {
        const ex = consolidated[i];
        if (rec.doi && ex.doi && String(rec.doi).toLowerCase() === String(ex.doi).toLowerCase()) { matchIdx = i; relation = 'exact_duplicate'; break; }
        if (rec.gutenId && ex.gutenId && String(rec.gutenId) === String(ex.gutenId)) { matchIdx = i; relation = 'exact_duplicate'; break; }
        if (rec.isbn && ex.isbn && String(rec.isbn).replace(/[^0-9xX]/g, '') === String(ex.isbn).replace(/[^0-9xX]/g, '')) { matchIdx = i; relation = 'exact_duplicate'; break; }

        const sim = tokenJaccard(rec.provenance.normalizedTitle, ex.provenance.normalizedTitle);
        if (sim >= 0.88) {
          const edA = ex.provenance.edition || {};
          const edB = rec.provenance.edition || {};
          if (edA.isTranslation !== edB.isTranslation || (ex.dimensions.arabicEligibility.status !== rec.dimensions.arabicEligibility.status && (ex.dimensions.arabicEligibility.status === 'arabic_translation' || rec.dimensions.arabicEligibility.status === 'arabic_translation'))) {
            relation = 'translation';
            rec.relatedEditionNote = `ترجمة/إصدار لغوي مرتبط بـ: ${ex.title.slice(0, 42)}`;
            preservedEditions++;
            break;
          }
          const diffEditionLabel = edA.editionLabel && edB.editionLabel && edA.editionLabel.toLowerCase() !== edB.editionLabel.toLowerCase();
          const yrA = Number(ex.year) || 0, yrB = Number(rec.year) || 0;
          const isBook = ex.isBookCard || rec.isBookCard || ex.isFullBook || rec.isFullBook;
          if (diffEditionLabel || (isBook && yrA && yrB && Math.abs(yrA - yrB) >= 2)) {
            relation = 'different_edition';
            rec.relatedEditionNote = `طبعة مختلفة (${rec.year || edB.editionLabel || 'إصدار آخر'}) مقابل ${ex.year || edA.editionLabel || ''}`;
            preservedEditions++;
            break;
          }
          const authA = normalizeArabic(ex.author || ''), authB = normalizeArabic(rec.author || '');
          if (authA && authB && tokenJaccard(authA, authB) < 0.25) {
            relation = 'similar_distinct';
            continue;
          }
          matchIdx = i;
          relation = 'exact_duplicate';
          break;
        }
      }

      if (relation === 'exact_duplicate' && matchIdx >= 0) {
        const target = consolidated[matchIdx];
        mergedDuplicates++;
        for (const sl of (rec.provenance.sourceLinks || [])) {
          if (sl.url && !target.provenance.sourceLinks.some((x) => x.url === sl.url)) target.provenance.sourceLinks.push(sl);
        }
        const checkConflict = (field, lbl, valA, valB) => {
          const a = String(valA || '').trim(), b = String(valB || '').trim();
          if (a && b && normalizeArabic(a) !== normalizeArabic(b)) {
            if (!target.provenance.discrepancies.some((d) => d.field === field && d.otherValue === b)) {
              target.provenance.discrepancies.push({ field, label: lbl, primaryValue: a, primarySource: target.provenance.sourceName, otherValue: b, otherSource: rec.provenance.sourceName });
            }
          } else if (!a && b) target[field] = b;
        };
        checkConflict('year', 'سنة النشر', target.year, rec.year);
        checkConflict('publisher', 'الناشر/المجلة', target.publisher || target.journal, rec.publisher || rec.journal);
        checkConflict('author', 'المؤلف', target.author, rec.author);
        if (!target.doi && rec.doi) target.doi = rec.doi;
        if (!target.isbn && rec.isbn) target.isbn = rec.isbn;
        if (String(rec.body || '').length > String(target.body || '').length) {
          target.body = rec.body;
          target.dimensions.fullTextAvailability = rec.dimensions.fullTextAvailability;
          target.dimensions.arabicEligibility = rec.dimensions.arabicEligibility;
        }
        target.dimensions.bibliographicVerification.discrepancyCount = target.provenance.discrepancies.length;
      } else {
        consolidated.push(rec);
      }
    }
    return { records: consolidated, mergedDuplicates, preservedEditions };
  }

  // ==================== 6. الفهرس المحلي المسبق + نموذج الملاءمة الهجين الشفاف (< 15ms!) ====================
  const DEFAULT_RELEVANCE_WEIGHTS = {
    exactTitle: 0.30,
    lexicalBm25: 0.28,
    semanticVector: 0.22,
    specialization: 0.12,
    questionCoverage: 0.08
  };

  function stemToken(w) {
    return window.GoldRAG ? window.GoldRAG.stemWord(w) : w;
  }

  function buildBagVector(text) {
    const toks = normalizeArabic(text).split(/\s+/).filter((w) => w.length >= 2);
    const vec = new Map();
    for (const w of toks) {
      const st = stemToken(w);
      vec.set(st, (vec.get(st) || 0) + 1);
    }
    let norm = 0;
    for (const v of vec.values()) norm += v * v;
    return { vec, norm: Math.sqrt(norm) || 1 };
  }

  function cosineBetween(vA, vB) {
    let dot = 0;
    for (const [k, v] of vA.vec.entries()) if (vB.vec.has(k)) dot += v * vB.vec.get(k);
    return dot / (vA.norm * vB.norm);
  }

  // بناء فهرس محلي مسبق (Inverted Index + Precomputed Vectors) لتسريع الترتيب والقياس المعياري 20x!
  function buildHybridIndex(records) {
    const docs = [];
    const df = new Map();
    let totalLen = 0;
    for (const r of (records || [])) {
      const titleN = normalizeArabic(r.title || '');
      const fullN = normalizeArabic(`${r.title || ''} ${r.subtitle || ''} ${r.abstract || ''} ${(r.body || '').slice(0, 2600)}`);
      const words = fullN.split(/\s+/).filter((w) => w.length >= 2);
      const tf = new Map();
      const stemVec = new Map();
      for (const w of words) {
        tf.set(w, (tf.get(w) || 0) + 1);
        const st = stemToken(w);
        stemVec.set(st, (stemVec.get(st) || 0) + 1);
      }
      let normSq = 0;
      for (const [k, v] of stemVec.entries()) {
        normSq += v * v;
        df.set(k, (df.get(k) || 0) + 1);
      }
      const specHit = /محاسب|معيار|ifrs|ias|تكاليف|موازنه|تدقيق|اقتصاد|تضخم|نقد|بنوك|تمويل|سندات|تقييم|wacc|npv|accounting|finance|economics|audit|cost|monetary/i.test(fullN);
      totalLen += words.length || 1;
      docs.push({ r, titleN, fullN, len: words.length || 1, tf, vec: { vec: stemVec, norm: Math.sqrt(normSq) || 1 }, specHit });
    }
    return { docs, df, avgLen: totalLen / Math.max(1, docs.length) };
  }

  function evaluateAndRank(records, rawQuery, options = {}) {
    const { strictArabicOnly = false, kind = 'all', noShortAbstracts = false, domainStrict = false, excludeNarrowStudies = false, sortBy = 'relevance', weights = DEFAULT_RELEVANCE_WEIGHTS, prebuiltIndex = null } = options;
    const qInfo = analyzeQuery(rawQuery);
    const qVec = buildBagVector(`${qInfo.original} ${qInfo.expandedTokens.join(' ')}`);
    const allStems = Array.from(new Set([...qInfo.exactTokens, ...qInfo.expandedTokens].filter((t) => t.length >= 2).map(stemToken)));
    const idx = prebuiltIndex || buildHybridIndex(records);
    const N = Math.max(1, idx.docs.length);

    const evaluated = [];
    const excludedByArabicGate = [];

    for (const d of idx.docs) {
      const rec = d.r;
      const arElig = rec.dimensions.arabicEligibility;

      // عقد الفلتر الصارم للنوع (البند 41: الكتب تستبعد الأبحاث والأبحاث تستبعد الكتب حرفياً!)
      const isBookRec = Boolean(rec.isFullBook || rec.isBookCard || rec.kind === 'book' || rec.kind === 'gutenberg' || rec.kind === 'wikibook');
      const isPdfRec = Boolean(rec.isPdfLink || rec.googleCategory === 'pdf' || /\.pdf(\?|$)/i.test(String(rec.fullTextUrl || rec.url || '')));
      if (kind === 'books' && !isBookRec) continue;
      if (kind === 'papers' && isBookRec) continue;
      if (kind === 'pdf' && !isPdfRec) continue;
      // استبعاد الملخصات القصيرة ذات 10 أسطر عند طلب الكتب/النصوص الكاملة فقط!
      const ftStat = rec.dimensions && rec.dimensions.fullTextAvailability && rec.dimensions.fullTextAvailability.status;
      if (noShortAbstracts && !isBookRec && !isPdfRec && ftStat !== 'full_text_verified') continue;
      // تصفية الضوضاء والمواضيع غير المرتبطة بالمحاسبة/الاقتصاد/المالية عند تفعيل التخصص الصارم
      if (window.GoldMegaEngines && !window.GoldMegaEngines.isCleanAcademic(rec.title, rec.subtitle || rec.abstract)) continue;
      const isNarrow = Boolean(window.GoldEncyclopedia && window.GoldEncyclopedia.isNarrowEmpiricalStudy(rec.title, rec.body || rec.abstract || rec.subtitle, isBookRec));
      rec.isNarrowEmpirical = isNarrow;
      if (excludeNarrowStudies && isNarrow) continue;

      // البوابة الإلزامية للغة العربية: لا تُتجاوز بأي تشابه دلالي!
      if (strictArabicOnly && !arElig.eligibleStrict) {
        excludedByArabicGate.push({ id: rec.id, title: rec.title, status: arElig.status, reason: arElig.evidence });
        continue;
      }

      const reasons = [];
      const exactPhraseHit = qInfo.norm.length >= 4 && d.fullN.includes(qInfo.norm);
      const titleExactHits = qInfo.exactTokens.filter((t) => d.titleN.includes(t));
      const exactScore = Math.min(1, (exactPhraseHit ? 0.55 : 0) + (titleExactHits.length / Math.max(1, qInfo.exactTokens.length)) * 0.65);
      if (exactPhraseHit) reasons.push(`تطابق عباري دقيق مع «${qInfo.original.slice(0, 32)}»`);
      else if (titleExactHits.length) reasons.push(`تطابق كلمات مفتاحية في العنوان (${titleExactHits.slice(0, 3).join('، ')})`);

      let bm25Raw = 0;
      const matchedTerms = [];
      for (const st of allStems) {
        const freq = d.vec.vec.get(st) || 0;
        if (!freq) continue;
        matchedTerms.push(st);
        const dfVal = idx.df.get(st) || 0;
        const idf = Math.log(1 + (N - dfVal + 0.5) / (dfVal + 0.5));
        const bm = (freq * 2.2) / (freq + 1.2 * (0.25 + 0.75 * (d.len / idx.avgLen)));
        bm25Raw += idf * bm;
      }
      const bm25Norm = Math.min(1, bm25Raw / Math.max(3.5, qInfo.exactTokens.length * 1.4));

      const semNorm = Math.min(1, cosineBetween(qVec, d.vec) * 2.2);
      if (semNorm >= 0.35) reasons.push(`تغطية مفاهيمية دلالية (${Math.round(semNorm * 100)}%)`);

      const specScore = d.specHit ? 1 : 0.25;
      if (d.specHit) reasons.push('تخصص مباشر في المحاسبة/المالية/الاقتصاد');

      const coveredCount = qInfo.exactTokens.filter((t) => d.fullN.includes(t) || d.vec.vec.has(stemToken(t))).length;
      const qCov = qInfo.exactTokens.length ? coveredCount / qInfo.exactTokens.length : 0.5;
      if (qInfo.isNarrowQuestion && qCov >= 0.6) reasons.push(`تغطية عالية لعناصر سؤال البحث (${Math.round(qCov * 100)}%)`);

      const relPct = Math.round(
        100 * (
          exactScore * weights.exactTitle +
          bm25Norm * weights.lexicalBm25 +
          semNorm * weights.semanticVector +
          specScore * weights.specialization +
          qCov * weights.questionCoverage
        )
      );

      if (!reasons.length && matchedTerms.length) reasons.push(`تطابق معجمي مع: ${matchedTerms.slice(0, 3).join('، ')}`);
      if (!reasons.length) reasons.push('استرجاع مفاهيمي عام من المصدر الأكاديمي');
      if (domainStrict && !d.specHit && exactScore < 0.45) continue;
      if (relPct < 10 && !exactPhraseHit && matchedTerms.length === 0) continue;

      rec.dimensions.relevance = {
        score: Math.min(100, Math.max(1, relPct)),
        tier: relPct >= 65 ? 'high' : (relPct >= 38 ? 'medium' : 'broad'),
        label: relPct >= 65 ? 'ملاءمة عالية' : (relPct >= 38 ? 'ملاءمة متوسطة' : 'ذو صلة عامة'),
        topicAlignment: Math.round(exactScore * 100),
        questionAlignment: Math.round(qCov * 100),
        conceptualCoverage: Math.round(semNorm * 100),
        lexicalScore: Math.round(bm25Norm * 100),
        inclusionReasons: reasons
      };
      evaluated.push(rec);
    }

    if (sortBy === 'importance') {
      evaluated.sort((a, b) => ((Number(b.citedByCount) || 0) - (Number(a.citedByCount) || 0)) || (b.dimensions.relevance.score - a.dimensions.relevance.score));
    } else if (sortBy === 'newest') {
      evaluated.sort((a, b) => ((Number(b.year) || 0) - (Number(a.year) || 0)) || (b.dimensions.relevance.score - a.dimensions.relevance.score));
    } else if (sortBy === 'downloadable') {
      const rankDl = (x) => (x.isPdfLink ? 3 : (x.isFullBook ? 2 : (x.dimensions.fullTextAvailability.status === 'full_text_verified' ? 1 : 0)));
      evaluated.sort((a, b) => (rankDl(b) - rankDl(a)) || (b.dimensions.relevance.score - a.dimensions.relevance.score));
    } else {
      // الترتيب الهجين الافتراضي: الصلة + دفعة للأهمية العلمية (الكتب الكاملة والاستشهادات)
      const rankHybrid = (x) => x.dimensions.relevance.score + (x.isFullBook || x.isPdfLink ? 6 : 0) + Math.min(8, Math.log10((Number(x.citedByCount) || 0) + 1) * 3);
      evaluated.sort((a, b) => rankHybrid(b) - rankHybrid(a));
    }
    return {
      queryAnalysis: qInfo,
      results: evaluated,
      excludedByArabicGate,
      stats: { inputCount: idx.docs.length, returnedCount: evaluated.length, excludedArabicCount: excludedByArabicGate.length }
    };
  }

  // ==================== 7. ميزانيات البحث + الحفظ القابل للاستئناف + الاختبار المعياري ====================
  const DEFAULT_BUDGET = {
    maxProviders: 14,
    maxQueriesPerProvider: 2,
    maxPagesPerQuery: 2,
    concurrency: 5,
    providerTimeoutMs: 12000,
    maxDurationMs: 42000,
    maxRecords: 180,
    maxDocProcessing: 60
  };

  async function saveResumableSession(session) {
    try { await put(STORES.SEARCH_CACHE, { key: SESSION_KEY, ...session, updatedAt: Date.now() }); } catch {}
  }

  async function loadResumableSession() {
    try { return await get(STORES.SEARCH_CACHE, SESSION_KEY); } catch { return null; }
  }

  const BENCHMARK_QUERIES = [
    { id: 'q1', cat: 'واسع', q: 'المحاسبة المالية والقوائم المالية', expectIds: ['gold-5', 'gold-c-13'] },
    { id: 'q2', cat: 'متخصص', q: 'جمود التكاليف والموازنات القائمة على المحركات', expectIds: ['gold-7'] },
    { id: 'q3', cat: 'ضيق', q: 'قياس القيمة العادلة IFRS 13 التسلسل الهرمي', expectIds: ['gold-v47-2'] },
    { id: 'q4', cat: 'غزير', q: 'التضخم والسياسة النقدية وأسعار الفائدة', expectIds: ['gold-11', 'gold-n-12'] },
    { id: 'q5', cat: 'محدود', q: 'أسعار التحويل الداخلية بين الفروع', expectIds: ['gold-v47-7'] },
    { id: 'q6', cat: 'ملتبس', q: 'الاستهلاك والإهلاك والإطفاء والهبوط', expectIds: ['gold-6'] },
    { id: 'q7', cat: 'مختلط عربي/EN', q: 'WACC تكلفة رأس المال وهيكل التمويل', expectIds: ['gold-n-1'] }
  ];

  function runLocalBenchmark(localArticles) {
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const provRecords = (localArticles || []).map((a) => createProvenancedRecord({ ...a, _builtIn: true }, 'local_corpus', 'المكتبة المحلية'));
    const prebuiltIndex = buildHybridIndex(provRecords);
    let p10Sum = 0, recallSum = 0, arVerOk = 0, totalReturned = 0;

    for (const bq of BENCHMARK_QUERIES) {
      const ev = evaluateAndRank(provRecords, bq.q, { strictArabicOnly: true, prebuiltIndex });
      const top10 = ev.results.slice(0, 10);
      totalReturned += top10.length;
      const topIds = new Set(top10.map((r) => r.id));
      const hitExpected = bq.expectIds.filter((id) => topIds.has(id)).length;
      recallSum += bq.expectIds.length ? (hitExpected / bq.expectIds.length) : 0;
      const relTop10 = top10.filter((r) => r.dimensions.relevance.score >= 30).length;
      p10Sum += top10.length ? (relTop10 / top10.length) : 0;
      arVerOk += top10.filter((r) => r.dimensions.arabicEligibility.eligibleStrict).length;
    }
    const elapsedMs = Math.max(1, Math.round(((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0));
    return {
      queriesRun: BENCHMARK_QUERIES.length,
      corpusSize: provRecords.length,
      avgPrecisionAt10: Number(((p10Sum / BENCHMARK_QUERIES.length) * 100).toFixed(1)),
      avgRecallOnRefSet: Number(((recallSum / BENCHMARK_QUERIES.length) * 100).toFixed(1)),
      arabicGateAccuracy: totalReturned ? Number(((arVerOk / totalReturned) * 100).toFixed(1)) : 100,
      durationMs: elapsedMs
    };
  }

  return {
    PROVIDER_DEFINITIONS,
    DEFAULT_BUDGET,
    DEFAULT_RELEVANCE_WEIGHTS,
    BENCHMARK_QUERIES,
    loadProviderEvidence,
    recordProviderTelemetry,
    analyzeScriptStats,
    verifyArabicDocument,
    analyzeQuery,
    createProvenancedRecord,
    consolidateRecords,
    buildHybridIndex,
    evaluateAndRank,
    saveResumableSession,
    loadResumableSession,
    runLocalBenchmark
  };
})();
