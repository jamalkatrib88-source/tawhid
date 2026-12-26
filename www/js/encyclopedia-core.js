/* نواة الموسوعة المعرفية القابلة للتعديل والتصنيف الهرمي والتمييز اللوني AL-MIZAN V79.0 */
window.GoldEncyclopedia = (() => {
  'use strict';

  const TREE_KEY = 'mizan_v79_knowledge_tree';
  const HL_KEY = 'mizan_v79_para_highlights';
  const { normalizeArabic } = window.GoldCore;

  const DEFAULT_TREE = [
    {
      id: 'dom_accounting', name: 'المحاسبة',
      specialties: [
        { id: 'acc_fin', name: 'المحاسبة المالية', kw: ['محاسبة مالية', 'قيد مزدوج', 'أصول', 'التزامات', 'financial accounting'] },
        { id: 'acc_mgmt', name: 'المحاسبة الإدارية', kw: ['محاسبة إدارية', 'قرارات إدارية', 'بطاقة الأداء', 'management accounting'] },
        { id: 'acc_cost', name: 'محاسبة التكاليف', kw: ['تكاليف', 'جمود التكاليف', 'تعادل', 'انحرافات', 'abc', 'cost accounting', 'cost stickiness'] },
        { id: 'acc_gov', name: 'المحاسبة الحكومية', kw: ['محاسبة حكومية', 'ipsas', 'قطاع عام', 'موازنة عامة', 'government accounting'] },
        { id: 'acc_tax', name: 'المحاسبة الضريبية', kw: ['ضريبة', 'ضرائب مؤجلة', 'قيمة مضافة', 'زكاة', 'vat', 'ias 12', 'tax accounting'] },
        { id: 'acc_audit', name: 'التدقيق والمراجعة', kw: ['تدقيق', 'مراجعة', 'isa', 'iaasb', 'auditing', 'assurance'] },
        { id: 'acc_ifrs', name: 'المعايير الدولية IFRS و IAS', kw: ['ifrs', 'ias', 'القيمة العادلة', 'الاعتراف بالإيراد', 'الإيجار', 'مخصصات', 'إهلاك'] },
        { id: 'acc_local', name: 'المعايير والتشريعات المحاسبية المحلية', kw: ['تشريع', 'قانون تجاري', 'معايير محلية', 'socpa', 'نظام محاسبي'] },
        { id: 'acc_fs', name: 'إعداد القوائم المالية والإفصاح', kw: ['قوائم مالية', 'إفصاح', 'قائمة الدخل', 'المركز المالي', 'التدفقات النقدية', 'ifrs 18', 'ias 7'] },
        { id: 'acc_ctrl', name: 'الرقابة الداخلية والحوكمة', kw: ['رقابة داخلية', 'حوكمة', 'لجنة التدقيق', 'مخاطر احتيال', 'coso', 'corporate governance'] },
        { id: 'acc_erp', name: 'المحاسبة الإلكترونية ونظم ERP', kw: ['إلكترونية', 'erp', 'أمين', 'نظم معلومات محاسبية', 'شجرة الحسابات', 'ais'] },
        { id: 'acc_adv', name: 'المحاسبة المتقدمة والتحليل المحاسبي', kw: ['قوائم موحدة', 'اندماج', 'استحواذ', 'جودة الأرباح', 'إدارة الأرباح', 'قضائية', 'ifrs 3', 'ifrs 10'] }
      ]
    },
    {
      id: 'dom_finance', name: 'الإدارة المالية',
      specialties: [
        { id: 'fin_corp', name: 'الإدارة المالية للشركات', kw: ['إدارة مالية', 'هيكل رأس المال', 'توزيعات', 'corporate finance'] },
        { id: 'fin_anal', name: 'التحليل المالي', kw: ['تحليل مالي', 'نسب مالية', 'دوبونت', 'ربحية', 'سيولة', 'financial analysis'] },
        { id: 'fin_plan', name: 'التخطيط المالي والموازنات', kw: ['تخطيط مالي', 'موازنة تقديرية', 'موازنات', 'dbb', 'budgeting'] },
        { id: 'fin_cash', name: 'إدارة التدفقات النقدية والخزينة', kw: ['خزينة', 'رأس المال العامل', 'دورة التحويل النقدي', 'ccc', 'treasury', 'cash management'] },
        { id: 'fin_inv', name: 'التمويل والاستثمار', kw: ['استثمار', 'محفظة', 'أسهم', 'سندات', 'capm', 'mpt', 'investment'] },
        { id: 'fin_val', name: 'تقييم الشركات والمشروعات', kw: ['تقييم الشركات', 'dcf', 'npv', 'irr', 'wacc', 'جدوى اقتصادية', 'valuation'] },
        { id: 'fin_risk', name: 'إدارة المخاطر المالية', kw: ['مخاطر مالية', 'تحوط', 'مشتقات', 'خسائر ائتمانية', 'ifrs 9', 'risk management'] },
        { id: 'fin_inst', name: 'التمويل المؤسسي', kw: ['تمويل مؤسسي', 'تمويل إسلامي', 'صكوك', 'رأس مال جريء', 'institutional finance'] },
        { id: 'fin_intl', name: 'التمويل الدولي', kw: ['تمويل دولي', 'أسعار الصرف', 'عملات أجنبية', 'international finance'] },
        { id: 'fin_cred', name: 'الائتمان وإدارة الديون', kw: ['ائتمان', 'ديون', 'تصنيف ائتماني', 'سندات سيادية', 'credit risk', 'debt'] }
      ]
    },
    {
      id: 'dom_economics', name: 'الاقتصاد',
      specialties: [
        { id: 'eco_mm', name: 'الاقتصاد الجزئي والكلي', kw: ['اقتصاد كلي', 'اقتصاد جزئي', 'ناتج محلي', 'عرض وطلب', 'gdp', 'macroeconomics', 'microeconomics'] },
        { id: 'eco_intl', name: 'الاقتصاد الدولي', kw: ['اقتصاد دولي', 'ميزان المدفوعات', 'international economics'] },
        { id: 'eco_mon', name: 'الاقتصاد النقدي والمصرفي', kw: ['اقتصاد نقدي', 'بنك مركزي', 'تضخم', 'فائدة', 'بازل', 'monetary', 'banking'] },
        { id: 'eco_fin', name: 'الاقتصاد المالي', kw: ['اقتصاد مالي', 'تسعير الأصول', 'كفاءة السوق', 'financial economics'] },
        { id: 'eco_met', name: 'الاقتصاد القياسي', kw: ['اقتصاد قياسي', 'انحدار', 'سلاسل زمنية', 'p-value', 'econometrics', 'regression'] },
        { id: 'eco_pol', name: 'السياسات الاقتصادية', kw: ['سياسة نقدية', 'سياسة مالية', 'دعم', 'إنفاق حكومي', 'economic policy'] },
        { id: 'eco_dev', name: 'التنمية الاقتصادية', kw: ['تنمية اقتصادية', 'نمو مستدام', 'فقر', 'development economics'] },
        { id: 'eco_trd', name: 'التجارة الدولية', kw: ['تجارة دولية', 'ميزة نسبية', 'جمارك', 'صادرات', 'international trade'] },
        { id: 'eco_mkt', name: 'الأسواق المالية', kw: ['أسواق مالية', 'بورصة', 'فقاعات', 'أزمات مالية', 'financial markets'] },
        { id: 'eco_dig', name: 'الاقتصاد الرقمي', kw: ['اقتصاد رقمي', 'تحول رقمي', 'عملات رقمية', 'تكنولوجيا مالية', 'fintech', 'digital economy'] }
      ]
    }
  ];

  function getTree() {
    try {
      const saved = JSON.parse(localStorage.getItem(TREE_KEY) || 'null');
      return Array.isArray(saved) && saved.length ? saved : JSON.parse(JSON.stringify(DEFAULT_TREE));
    } catch { return JSON.parse(JSON.stringify(DEFAULT_TREE)); }
  }

  function saveTree(tree) {
    try { localStorage.setItem(TREE_KEY, JSON.stringify(tree)); } catch {}
    return tree;
  }

  function resetTree() {
    const fresh = JSON.parse(JSON.stringify(DEFAULT_TREE));
    saveTree(fresh);
    return fresh;
  }

  function addDomain(name) {
    const clean = String(name || '').trim().slice(0, 48);
    if (!clean) return null;
    const tree = getTree();
    const dom = { id: 'dom_' + Date.now(), name: clean, specialties: [] };
    tree.push(dom);
    saveTree(tree);
    return dom;
  }

  function addSpecialty(domainId, name, kwList = []) {
    const clean = String(name || '').trim().slice(0, 60);
    if (!clean) return null;
    const tree = getTree();
    const dom = tree.find((d) => d.id === domainId);
    if (!dom) return null;
    const sp = { id: 'sp_' + Date.now(), name: clean, kw: kwList.length ? kwList : [clean] };
    dom.specialties.push(sp);
    saveTree(tree);
    return sp;
  }

  function renameSpecialty(domainId, specId, newName) {
    const clean = String(newName || '').trim().slice(0, 60);
    if (!clean) return false;
    const tree = getTree();
    const dom = tree.find((d) => d.id === domainId);
    if (!dom) return false;
    const sp = dom.specialties.find((s) => s.id === specId);
    if (!sp) return false;
    sp.name = clean;
    saveTree(tree);
    return true;
  }

  function deleteSpecialty(domainId, specId) {
    const tree = getTree();
    const dom = tree.find((d) => d.id === domainId);
    if (!dom) return false;
    dom.specialties = dom.specialties.filter((s) => s.id !== specId);
    saveTree(tree);
    return true;
  }

  function moveSpecialty(domainId, specId, dir = -1) {
    const tree = getTree();
    const dom = tree.find((d) => d.id === domainId);
    if (!dom) return false;
    const idx = dom.specialties.findIndex((s) => s.id === specId);
    const tgt = idx + dir;
    if (idx < 0 || tgt < 0 || tgt >= dom.specialties.length) return false;
    const tmp = dom.specialties[idx];
    dom.specialties[idx] = dom.specialties[tgt];
    dom.specialties[tgt] = tmp;
    saveTree(tree);
    return true;
  }

  function flattenSpecialties() {
    const out = [];
    getTree().forEach((d) => {
      (d.specialties || []).forEach((s) => out.push({ domainId: d.id, domainName: d.name, ...s }));
    });
    return out;
  }

  const NARROW_TITLE_RE = /^(?:أثر|تأثير|دور|علاقة|قياس\s+أثر|قياس\s+علاقة|مدى\s+تطبيق|فاعلية|انعكاس|the\s+impact\s+of|the\s+effect\s+of|the\s+role\s+of|relationship\s+between)\b/i;
  const REFERENCE_SIGNAL_RE = /(?:كتاب|مرجع|دليل|موسوعة|معيار|أصول|مبادئ|نظرية|تشريع|قانون|منهج|إطار\s+مفاهيمي|textbook|handbook|manual|standard|framework|principles\s+of|guide)/i;

  function isNarrowEmpiricalStudy(title = '', body = '', isBook = false) {
    if (isBook) return false;
    const t = String(title || '').trim();
    const b = String(body || '').trim();
    if (REFERENCE_SIGNAL_RE.test(t)) return false;
    const words = b ? b.split(/\s+/).length : 0;
    if (words >= 1800) return false;
    if (NARROW_TITLE_RE.test(t)) return true;
    if (/(?:أثر\s+.{3,35}\s+على|دور\s+.{3,35}\s+في\s+.{3,35}|دراسة\s+تطبيقية\s+على\s+(?:شركة|بنك|عينة|قطاع))/i.test(t) && words < 1200) return true;
    return false;
  }

  function classifyHierarchy(doc) {
    const title = String((doc && doc.title) || '');
    const body = String((doc && (doc.body || doc.abstract || doc.subtitle)) || '');
    const hay = normalizeArabic(`${title} ${body.slice(0, 3000)}`);
    const flat = flattenSpecialties();
    const fallbackDom = DEFAULT_TREE[0];
    let best = flat[0] || { domainId: fallbackDom.id, domainName: fallbackDom.name, ...fallbackDom.specialties[0] };
    let bestScore = 0;
    const matchedKw = [];

    for (const sp of flat) {
      let sc = 0;
      for (const kw of (sp.kw || [])) {
        const kn = normalizeArabic(kw);
        if (kn && hay.includes(kn)) {
          sc += kn.length >= 6 ? 2 : 1;
          if (matchedKw.length < 6 && !matchedKw.includes(kw)) matchedKw.push(kw);
        }
      }
      if (sc > bestScore) { bestScore = sc; best = sp; }
    }

    const narrow = isNarrowEmpiricalStudy(title, body, Boolean(doc && (doc.isFullBook || doc.isBookCard)));
    const topic = narrow ? 'دراسات تجريبية متخصصة' : ((doc && (doc.isFullBook || doc.isBookCard)) ? 'كتب ومراجع كاملة' : 'أدلة ومعايير وشروحات');
    const subTopic = matchedKw[0] || best.name;

    return {
      domainId: best.domainId,
      domainName: best.domainName,
      specialtyId: best.id,
      specialtyName: best.name,
      topic,
      subTopic,
      pathLabel: `${best.domainName} ← ${best.name} ← ${topic}`,
      keywords: matchedKw.length ? matchedKw : [best.name],
      isNarrowStudy: narrow,
      confidence: bestScore >= 3 ? 'high' : (bestScore >= 1 ? 'medium' : 'low')
    };
  }

  function getDocHighlights(docId) {
    try {
      const all = JSON.parse(localStorage.getItem(HL_KEY) || '{}');
      return (all && all[docId]) || {};
    } catch { return {}; }
  }

  function setParagraphAnnotation(docId, paraIndex, { color = null, comment = null } = {}) {
    if (!docId || paraIndex === null || paraIndex === undefined) return {};
    try {
      const all = JSON.parse(localStorage.getItem(HL_KEY) || '{}');
      if (!all[docId]) all[docId] = {};
      const prev = all[docId][String(paraIndex)] || {};
      const next = {
        color: color === 'none' ? '' : (color !== null ? color : (prev.color || '')),
        comment: comment !== null ? String(comment).trim() : (prev.comment || ''),
        updatedAt: Date.now()
      };
      if (!next.color && !next.comment) delete all[docId][String(paraIndex)];
      else all[docId][String(paraIndex)] = next;
      localStorage.setItem(HL_KEY, JSON.stringify(all));
      return all[docId];
    } catch { return {}; }
  }

  function getAllHighlightsBackup() {
    try { return JSON.parse(localStorage.getItem(HL_KEY) || '{}'); } catch { return {}; }
  }

  function restoreHighlightsBackup(map) {
    if (!map || typeof map !== 'object') return;
    try {
      const cur = getAllHighlightsBackup();
      localStorage.setItem(HL_KEY, JSON.stringify({ ...cur, ...map }));
    } catch {}
  }


  const TAGS_KEY = 'mizan_v84_doc_tags';
  const TRANS_GLOSS_KEY = 'mizan_v84_trans_glossary';
  const FSRS_STATE_KEY = 'mizan_v84_fsrs_state';

  const DEFAULT_TRANS_GLOSS = {
    'Cost Stickiness': 'جمود التكاليف',
    'Fair Value': 'القيمة العادلة',
    'Provisions': 'المخصصات',
    'Contingent Liabilities': 'الالتزامات المحتملة',
    'Impairment': 'هبوط القيمة',
    'Deferred Tax': 'الضرائب المؤجلة',
    'Right-of-Use Asset': 'أصل حق الاستخدام'
  };

  function getDocTags(docId) {
    try { const all = JSON.parse(localStorage.getItem(TAGS_KEY) || '{}'); return Array.isArray(all[docId]) ? all[docId] : []; }
    catch { return []; }
  }
  function setDocTags(docId, tagsArr) {
    if (!docId) return [];
    const clean = Array.from(new Set((Array.isArray(tagsArr) ? tagsArr : String(tagsArr || '').split(/[,،#]+/)).map((t) => String(t || '').trim().replace(/^#/, '').slice(0, 28)).filter(Boolean))).slice(0, 10);
    try {
      const all = JSON.parse(localStorage.getItem(TAGS_KEY) || '{}');
      if (clean.length) all[docId] = clean; else delete all[docId];
      localStorage.setItem(TAGS_KEY, JSON.stringify(all));
    } catch {}
    return clean;
  }
  function getAllTags() {
    try {
      const all = JSON.parse(localStorage.getItem(TAGS_KEY) || '{}');
      const set = new Set();
      Object.values(all).forEach((arr) => (arr || []).forEach((t) => set.add(t)));
      return Array.from(set);
    } catch { return []; }
  }

  function getTranslationGlossary() {
    try {
      const saved = JSON.parse(localStorage.getItem(TRANS_GLOSS_KEY) || '{}');
      return { ...DEFAULT_TRANS_GLOSS, ...(saved && typeof saved === 'object' ? saved : {}) };
    } catch { return { ...DEFAULT_TRANS_GLOSS }; }
  }
  function setTranslationTerm(enTerm, arTerm) {
    const k = String(enTerm || '').trim().slice(0, 50), v = String(arTerm || '').trim().slice(0, 60);
    if (!k || !v) return getTranslationGlossary();
    const cur = getTranslationGlossary();
    cur[k] = v;
    try { localStorage.setItem(TRANS_GLOSS_KEY, JSON.stringify(cur)); } catch {}
    return cur;
  }
  function formatGlossaryForPrompt() {
    const entries = Object.entries(getTranslationGlossary()).slice(0, 20);
    if (!entries.length) return '';
    return 'التزم بترجمة المصطلحات التالية حرفياً كما في المعجم الموحّد: ' + entries.map(([e, a]) => `${e} = ${a}`).join(' | ') + '.\n';
  }

  function computeFsrsNextDue(cardId, rating = 'good') {
    let stMap = {};
    try { stMap = JSON.parse(localStorage.getItem(FSRS_STATE_KEY) || '{}'); } catch {}
    const prev = stMap[cardId] || { s: 1.5, d: 5.0, reps: 0 };
    let { s, d, reps } = prev;
    if (rating === 'hard') {
      s = Math.max(1, Number((s * 0.85).toFixed(2)));
      d = Math.min(10, Number((d + 0.8).toFixed(2)));
    } else if (rating === 'easy') {
      s = Number((Math.max(2, s) * 2.6).toFixed(2));
      d = Math.max(1, Number((d - 0.7).toFixed(2)));
      reps += 1;
    } else {
      s = Number((Math.max(1.5, s) * (1.85 - (d - 1) * 0.05)).toFixed(2));
      reps += 1;
    }
    const days = Math.max(1, Math.min(180, Math.round(s)));
    stMap[cardId] = { s, d, reps, lastTs: Date.now() };
    try { localStorage.setItem(FSRS_STATE_KEY, JSON.stringify(stMap)); } catch {}
    return { dueTs: Date.now() + days * 86400000, days, stability: s, difficulty: d, reps };
  }

  return {
    DEFAULT_TREE, getDocTags, setDocTags, getAllTags, getTranslationGlossary, setTranslationTerm, formatGlossaryForPrompt, computeFsrsNextDue,
    getTree, saveTree, resetTree,
    addDomain, addSpecialty, renameSpecialty, deleteSpecialty, moveSpecialty,
    flattenSpecialties, isNarrowEmpiricalStudy, classifyHierarchy,
    getDocHighlights, setParagraphAnnotation, getAllHighlightsBackup, restoreHighlightsBackup
  };
})();
