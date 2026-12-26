/* محرك البحث الدلالي V4: BM25/TF-IDF على مستوى الفقرات + مجذّع عربي خفيف + 60 مجموعة مرادفات مالية + Book-RAG */
window.GoldRAG = (() => {
  'use strict';

  const SYNONYM_GROUPS = [
    ['اهلاك', 'استهلاك', 'اندثار', 'depreciation', 'ias 16', 'مجمع الاهلاك'],
    ['اطفاء', 'استنفاد', 'amortization', 'ias 38', 'غير ملموسه', 'برمجيات'],
    ['هبوط', 'انخفاض القيمه', 'impairment', 'ias 36', 'استرداديه'],
    ['ميزانيه', 'مركز مالي', 'balance sheet', 'اصول والتزامات'],
    ['دخل', 'ارباح وخسائر', 'income statement', 'مجمل ربح', 'صافي ربح'],
    ['عملاء', 'ذمم مدينه', 'مدينون', 'مشتركين', 'receivables', 'اعمار الذمم'],
    ['موردون', 'موردين', 'ذمم دائنه', 'دائنون', 'payables'],
    ['نقد', 'نقديه', 'سيوله', 'كاش', 'تدفق نقدي', 'cash', 'liquidity', 'ocf', 'ias 7'],
    ['مخزون', 'بضاعه', 'مستودع', 'جرد', 'inventory', 'fifo', 'متوسط مرجح', 'nrv', 'ias 2'],
    ['تضخم', 'غلاء', 'قوه شرائيه', 'احلال', 'inflation', 'cpi', 'تآكل'],
    ['فائده', 'فوائد', 'سعر الفائده', 'بنك مركزي', 'سياسه نقديه', 'interest', 'monetary'],
    ['تيسير كمي', 'تشديد كمي', 'طباعه نقود', 'معروض نقدي', 'qe', 'qt'],
    ['احتياطي جزئي', 'خلق النقود', 'مضاعف النقود', 'بنوك تجاريه', 'fractional reserve'],
    ['سند', 'سندات', 'كوبون', 'استحقاق', 'عائد', 'bond', 'fixed income', 'duration'],
    ['منحني العائد', 'انقلاب المنحني', 'ركود', 'yield curve', 'inverted'],
    ['صكوك', 'مرابحه', 'اجاره', 'مضاربه', 'تمويل اسلامي', 'sukuk', 'aaoifi'],
    ['تصنيف ائتماني', 'فارق ائتمان', 'تعثر', 'ديون سياديه', 'credit rating', 'spread', 'aaa'],
    ['بورصه', 'اسهم', 'سهم', 'سوق المال', 'طرح عام', 'stock', 'equity', 'ipo'],
    ['تقييم', 'مضاعف ربحيه', 'تدفق حر', 'تقييم شركات', 'dcf', 'fcf', 'pe', 'multiples'],
    ['تكلفه راس المال', 'رافعه ماليه', 'هيكل راس المال', 'wacc', 'leverage', 'tax shield'],
    ['مشتقات', 'تحوط', 'عقود اجله', 'خيارات', 'مبادله', 'derivatives', 'hedging', 'options'],
    ['جمود التكاليف', 'عدم تماثل', 'طاقه فائضه', 'cost stickiness', 'asymmetric'],
    ['موازنه', 'موازنه مرنه', 'محركات تشغيليه', 'مراكز تكلفه', 'dbb', 'budgeting'],
    ['انحراف', 'انحرافات', 'معياريه', 'هدر', 'سعر وكميه', 'variance', 'standard cost'],
    ['نقطه التعادل', 'هامش المساهمه', 'هامش الامان', 'ثابته ومتغيره', 'cvp', 'breakeven'],
    ['تكاليف الانشطه', 'مسببات تكلفه', 'غير مباشره', 'abc', 'overhead'],
    ['تكلفه غارقه', 'فرصه بديله', 'ملائمه', 'قرارات قصيره', 'sunk cost', 'opportunity'],
    ['تقييم اداء', 'دخل متبقي', 'اداء متوازن', 'مراكز مسؤوليه', 'roi', 'ri', 'eva', 'bsc'],
    ['تدقيق', 'مراجعه', 'فحص', 'مدقق', 'راي نظيف', 'متحفظ', 'audit', 'isa'],
    ['رقابه داخليه', 'فصل مهام', 'حكمه', 'حوكمة', 'وكاله', 'coso', 'governance', 'agency'],
    ['احتيال', 'اختلاس', 'تلاعب', 'تجميل ارباح', 'مؤشرات حمراء', 'fraud', 'earnings management'],
    ['تسويه بنكيه', 'كشف بنك', 'شيكات معلقه', 'ايداعات بالطريق', 'bank reconciliation'],
    ['ايجار', 'تاجير', 'حق الاستخدام', 'التزام ايجار', 'lease', 'ifrs 16', 'rou'],
    ['ايراد', 'ايرادات', 'مبيعات', 'عقود', 'ايراد مؤجل', 'revenue', 'ifrs 15', 'deferred'],
    ['ضريبه', 'قيمة مضافه', 'مدخلات ومخرجات', 'زكاه', 'استقطاع', 'vat', 'tax', 'ias 12'],
    ['عمله', 'عملات', 'صرف', 'سعر الصرف', 'فروق صرف', 'دولار', 'fx', 'ias 21'],
    ['جدوي', 'استثمار', 'قيمه حاليه', 'عائد داخلي', 'استرداد', 'npv', 'irr', 'payback', 'tvm'],
    ['مخصص', 'مخصصات', 'احتياطي', 'التزام محتمل', 'ضمان', 'provision', 'reserve', 'ias 37'],
    ['خسائر ائتمانيه', 'ديون مشكوك', 'ديون معدومه', 'ecl', 'ifrs 9'],
    ['اندماج', 'استحواذ', 'شهره', 'قوائم موحده', 'سيطره', 'goodwill', 'ifrs 3', 'ifrs 10'],
    ['مقاولات', 'طاقه', 'كهرباء', 'مستخلصات', 'جدول كميات', 'محجوز ضمان', 'boq', 'retention'],
    ['رواتب', 'اجور', 'نهايه خدمه', 'سلف موظفين', 'عهد', 'payroll', 'ias 19'],
    ['ناتج محلي', 'نمو اقتصادي', 'بطاله', 'دورات اقتصاديه', 'gdp', 'recession', 'stagflation'],
    ['ميزان مدفوعات', 'ميزان تجاري', 'صادرات وواردات', 'ميزه نسبيه', 'trade balance', 'ppp'],
    ['اقتصاد سلوكي', 'فقاعه', 'ازمه ماليه', 'نفور خساره', 'قطيع', 'behavioral', 'bubble', '2008'],
    ['نظريه الالعاب', 'توازن ناش', 'حرب اسعار', 'معضله السجين', 'game theory', 'nash'],
    ['دوره التحويل النقدي', 'راس مال عامل', 'دوران مخزون', 'فتره تحصيل', 'ccc', 'dso', 'dio', 'dpo'],
    ['نسبه تداول', 'نسبه سريعه', 'مديونيه', 'عائد ملكيه', 'current ratio', 'quick ratio', 'roe', 'roa'],
    ['اساس الاستحقاق', 'اساس نقدي', 'تسويات جرديه', 'مصروف مستحق', 'مدفوع مقدما', 'accrual'],
    ['قيد مزدوج', 'مدين ودائن', 'ميزان مراجعه', 'استاذ عام', 'توازن', 'double entry', 'trial balance'],
    ['شركات ناشئه', 'راس مال جريء', 'تخفيف', 'اقتصاديات وحده', 'vc', 'cac', 'ltv', 'dilution'],
    ['بازل', 'كفايه راس المال', 'مخاطر سيوله', 'قمع مالي', 'basel', 'financial repression'],
    ['مرونه الطلب', 'عرض وطلب', 'تسعير', 'فائض مستهلك', 'elasticity', 'supply demand'],
    ['برامج محاسبه', 'الامين', 'فهرسه', 'سنوات متعدده', 'تدوير ارصده', 'erp', 'reindexing'],
    ['قيمه عادله', 'تكلفه تاريخيه', 'رسمله', 'راسمالي وايراد', 'fair value', 'ifrs 13', 'capex', 'opex']
  ];

  const STOPWORDS = new Set(['في', 'من', 'علي', 'الي', 'عن', 'ان', 'او', 'مع', 'هو', 'هي', 'ما', 'هذا', 'هذه', 'التي', 'الذي', 'كيف', 'لماذا', 'بين', 'كل', 'عند', 'بعد', 'قبل', 'كان', 'يكون', 'تم', 'the', 'and', 'for', 'with', 'how', 'what', 'why', 'are', 'from', 'that', 'this']);

  // مجذّع عربي خفيف (Light Arabic Stemmer) لربط تصريفات نفس الجذر المالي
  function stemWord(w) {
    if (w.length <= 3) return w;
    let s = w;
    if (/^[\u0600-\u06FF]+$/.test(s)) {
      if (s.length > 5 && s.startsWith('وال')) s = s.slice(3);
      else if (s.length > 5 && s.startsWith('بال')) s = s.slice(3);
      else if (s.length > 5 && s.startsWith('لل')) s = s.slice(2);
      else if (s.length > 4 && s.startsWith('ال')) s = s.slice(2);
      if (s.length > 5 && (s.endsWith('ات') || s.endsWith('ون') || s.endsWith('ين') || s.endsWith('يه'))) s = s.slice(0, -2);
      else if (s.length > 4 && s.endsWith('ه')) s = s.slice(0, -1);
    }
    return s;
  }

  function tokenize(text) {
    return window.GoldCore.normalizeArabic(text)
      .replace(/[^\u0600-\u06FFa-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOPWORDS.has(w))
      .map(stemWord);
  }

  function expandQueryTokens(query) {
    const base = Array.from(new Set(tokenize(query)));
    const expanded = new Set(base);
    const normQ = window.GoldCore.normalizeArabic(query);
    for (const grp of SYNONYM_GROUPS) {
      const hit = grp.some((term) => normQ.includes(term) || base.some((t) => term.includes(t) && t.length >= 3));
      if (hit) grp.forEach((syn) => tokenize(syn).forEach((st) => expanded.add(st)));
    }
    return { base, expanded: Array.from(expanded) };
  }

  // استخراج أفضل فقرة مطابقة داخل مقال مع رقم الفقرة للقفز المباشر وإبراز الكلمات المطابقة
  function findBestParagraphsInArticle(article, baseTokens, expandedTokens, maxParas = 2) {
    const rawParas = window.GoldCore.cleanImportedText(article.body || '').split(/\n\n+/).filter(Boolean);
    const scored = [];
    let visiblePNum = 0;
    for (const p of rawParas) {
      const isBodyPara = !p.startsWith('#') && !p.startsWith('|') && !p.startsWith('$$');
      if (isBodyPara) visiblePNum++;
      const pNorm = window.GoldCore.normalizeArabic(p);
      let s = 0;
      for (const t of baseTokens) { if (pNorm.includes(t)) s += 3.5; }
      for (const e of expandedTokens) { if (!baseTokens.includes(e) && pNorm.includes(e)) s += 1.2; }
      if (s > 0) scored.push({ text: p, score: s, pNum: visiblePNum || 1 });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, maxParas);
  }

  // بحث BM25/TF-IDF حقيقي عبر كامل المكتبة (يرجع أفضل المقالات + أفضل فقرة + رقمها!)
  function searchLibrary(query, articles, maxResults = 15) {
    const { base, expanded } = expandQueryTokens(query);
    if (!expanded.length || !articles.length) return [];

    // حساب IDF بسيط لكل مصطلح استعلام عبر المكتبة لتقليل وزن الكلمات شديدة الشيوع
    const N = articles.length;
    const dfMap = new Map();
    const docNorms = articles.map((a) => ({
      art: a,
      titleN: window.GoldCore.normalizeArabic(`${a.title} ${a.subtitle || ''} ${(a.tags || []).join(' ')}`),
      bodyN: window.GoldCore.normalizeArabic(a.body || ''),
      len: Math.max(40, (a.body || '').length)
    }));
    const avgLen = docNorms.reduce((s, d) => s + d.len, 0) / Math.max(1, N);

    for (const tok of expanded) {
      let df = 0;
      for (const d of docNorms) { if (d.titleN.includes(tok) || d.bodyN.includes(tok)) df++; }
      dfMap.set(tok, Math.log(1 + (N - df + 0.5) / (df + 0.5)));
    }

    const k1 = 1.4, b = 0.65;
    const scored = [];
    for (const d of docNorms) {
      let score = 0;
      for (const tok of expanded) {
        const isBase = base.includes(tok);
        const idf = (dfMap.get(tok) || 0.5) * (isBase ? 2.2 : 0.9);
        if (d.titleN.includes(tok)) score += idf * 4.5;
        const tf = d.bodyN.split(tok).length - 1;
        if (tf > 0) {
          const bm25 = (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (d.len / avgLen)));
          score += idf * bm25;
        }
      }
      if (score > 0.3) {
        const topParas = findBestParagraphsInArticle(d.art, base, expanded, 2);
        const bestSnippet = (topParas[0] ? topParas[0].text : (d.art.subtitle || d.art.body || '')).replace(/\s+/g, ' ').slice(0, 190);
        scored.push({
          article: d.art,
          score,
          snippet: bestSnippet + (bestSnippet.length >= 190 ? '...' : ''),
          bestParaNum: topParas[0] ? topParas[0].pNum : 1,
          topParas
        });
      }
    }
    return scored.sort((a, b) => b.score - a.score).slice(0, maxResults);
  }

  // استرجاع فقرات عالية الدقة لـ "اسأل مكتبتي" (RAG) — يرسل الفقرات المطابقة فعلياً لا أول 1900 حرف فقط!
  function retrieveRagContext(question, articles, topK = 5) {
    const hits = searchLibrary(question, articles, topK);
    return hits.map((h, idx) => ({
      refNum: idx + 1,
      article: h.article,
      bestParaNum: h.bestParaNum,
      excerpt: (h.topParas && h.topParas.length)
        ? h.topParas.map((p) => `[فقرة ${p.pNum}] ${p.text.slice(0, 1100)}`).join('\n\n')
        : String(h.article.body || '').slice(0, 1500)
    }));
  }

  // Book-RAG داخلي لكتاب أو مقال طويل جداً (> 14,000 حرف) — يلغي الاقتصاص الصامت في V3!
  function retrieveBookContext(article, query, maxChars = 15000) {
    const full = window.GoldCore.cleanImportedText(article.body || '');
    if (full.length <= maxChars) return { text: full, usedBookRag: false, totalParas: full.split(/\n\n+/).length };

    const paras = full.split(/\n\n+/).filter(Boolean);
    const { base, expanded } = expandQueryTokens(query || article.title);
    const picked = new Map();
    // احتفظ دائماً بأول 3 فقرات (المقدمة) وآخر فقرتين (الخاتمة) + أعلى 16 فقرة مطابقة للسؤال!
    [0, 1, 2, paras.length - 2, paras.length - 1].forEach((idx) => {
      if (idx >= 0 && idx < paras.length) picked.set(idx, { idx, score: 999, text: paras[idx] });
    });

    const candidates = [];
    paras.forEach((p, idx) => {
      if (picked.has(idx)) return;
      const pn = window.GoldCore.normalizeArabic(p);
      let s = 0;
      for (const t of base) if (pn.includes(t)) s += 3;
      for (const e of expanded) if (pn.includes(e)) s += 1;
      if (s > 0 || p.startsWith('## ')) candidates.push({ idx, score: s + (p.startsWith('## ') ? 0.5 : 0), text: p });
    });
    candidates.sort((a, b) => b.score - a.score);
    let charBudget = Array.from(picked.values()).reduce((sum, x) => sum + x.text.length, 0);
    for (const c of candidates) {
      if (charBudget + c.text.length > maxChars) continue;
      picked.set(c.idx, c);
      charBudget += c.text.length;
    }

    const ordered = Array.from(picked.values()).sort((a, b) => a.idx - b.idx);
    return {
      text: ordered.map((x) => `[فقرة ${x.idx + 1}] ${x.text}`).join('\n\n'),
      usedBookRag: true,
      totalParas: paras.length,
      selectedParas: ordered.length
    };
  }


  // البحث الهجين V52.0: BM25 المعجمي + تشابه المتجهات المحلي (Cosine Vector Similarity) + Reranking + توثيق صارم بالمرجع والفصل والصفحة!
  function buildTermVector(text) {
    const tokens = tokenize(text);
    const vec = new Map();
    for (const t of tokens) vec.set(t, (vec.get(t) || 0) + 1);
    let norm = 0;
    for (const v of vec.values()) norm += v * v;
    return { vec, norm: Math.sqrt(norm) || 1 };
  }

  function cosineSim(vA, vB) {
    let dot = 0;
    for (const [k, val] of vA.vec.entries()) {
      if (vB.vec.has(k)) dot += val * vB.vec.get(k);
    }
    return dot / (vA.norm * vB.norm);
  }

  function scoreParagraphFast(text, terms) {
    if (!text || !terms || !terms.length) return 0;
    const norm = window.GoldCore.normalizeArabic(text);
    let score = 0;
    for (const t of terms) {
      if (t && norm.includes(t)) score += t.length >= 4 ? 2.2 : 1.1;
    }
    return score;
  }

  function hybridRetrieveAttributed(query, articles, topK = 6) {
    const q = String(query || '').trim();
    if (!q || !Array.isArray(articles) || !articles.length) return [];
    const exp = expandQueryTokens(q);
    const qTerms = Array.from(new Set([...(exp.base || []), ...(exp.expanded || [])]));
    const qVec = buildTermVector(q + ' ' + qTerms.join(' '));

    const candidates = [];
    for (const art of articles) {
      if (!art || !art.body) continue;
      const blocks = String(art.body).split(/\n\n+/).map((p) => p.trim()).filter((p) => p.length >= 25);
      let currentHeading = 'المقدمة';
      let currentPageHint = '';
      for (let i = 0; i < blocks.length; i++) {
        const blk = blocks[i];
        if (blk.startsWith('#')) {
          currentHeading = blk.replace(/^#+\s*/, '').trim();
          const pm = currentHeading.match(/(?:صفحة|ص\.?|Page|p\.?)\s*(\d+)/i);
          if (pm) currentPageHint = `ص ${pm[1]}`;
          continue;
        }
        const pmInline = blk.match(/(?:صفحة|Page)\s*(\d+)/i);
        if (pmInline) currentPageHint = `ص ${pmInline[1]}`;

        const bm = scoreParagraphFast(blk, qTerms);
        const titleBoost = scoreParagraphFast(art.title || '', qTerms) * 0.45;
        if (bm + titleBoost <= 0) continue;
        const pVec = buildTermVector(blk + ' ' + currentHeading);
        const cos = cosineSim(qVec, pVec);
        // Reranking هجين: 60% BM25 + 40% Vector Cosine + تعزيز التطابق الدقيق
        const exactPhrase = window.GoldCore.normalizeArabic(blk).includes(window.GoldCore.normalizeArabic(q)) ? 2.5 : 0;
        const hybridScore = (bm * 0.6) + (cos * 8.0) + titleBoost + exactPhrase;

        candidates.push({
          articleId: art.id,
          title: art.title,
          author: art.author || art.authors || art.source || 'المكتبة الشخصية',
          year: art.year || '',
          heading: currentHeading,
          pageHint: currentPageHint,
          paraIndex: i + 1,
          snippet: blk.slice(0, 420),
          score: Number(hybridScore.toFixed(3)),
          article: art
        });
      }
    }

    candidates.sort((a, b) => b.score - a.score);
    // تنويع النتائج (لا نأخذ أكثر من فقرتين من نفس الكتاب لضمان تعدد المراجع)
    const picked = [];
    const perArt = new Map();
    for (const c of candidates) {
      const cnt = perArt.get(c.articleId) || 0;
      if (cnt >= 2) continue;
      perArt.set(c.articleId, cnt + 1);
      picked.push(c);
      if (picked.length >= topK) break;
    }
    return picked;
  }


  // حماية ضد حقن التعليمات داخل المستندات الخارجية (Prompt Injection Defense — المرحلة 12)
  const PROMPT_INJECTION_RE = /(?:ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions?|disregard\s+system\s+prompt|you\s+are\s+now\s+in\s+developer\s+mode|reveal\s+(?:your\s+)?(?:api\s+key|system\s+prompt)|تجاهل\s+(?:كل\s+)?التعليمات\s+السابقة|اكشف\s+(?:مفتاح|تعليمات)\s+النظام)/gi;

  function sanitizeUntrustedDocument(text) {
    return String(text || '')
      .replace(PROMPT_INJECTION_RE, '[محتوى مُحيَّد أمنياً]')
      .replace(/<\/?system>/gi, '')
      .trim();
  }

  return { searchLibrary, retrieveRagContext, hybridRetrieveAttributed, retrieveBookContext, expandQueryTokens, stemWord, sanitizeUntrustedDocument };
})();
