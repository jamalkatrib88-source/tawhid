/* الجامعة المحاسبية الشخصية والمختبر التطبيقي الشامل وتكامل Gmail وQR AL-MIZAN V77.0 (Phases 4, 5, 8, 9, 10):
   - التصنيف الهرمي التلقائي لـ 18 مجالاً محاسبياً مع فلاتر تفاعلية
   - المختبر التطبيقي بـ 4 تبويبات: (1) القيود والتسوية والإقفال (2) دفتر الأستاذ T-Accounts (3) ميزان المراجعة والقوائم الثلاث (4) التسوية البنكية ومخزون IAS 2
   - تكامل Gmail OAuth 2.0 قراءة فقط (gmail.readonly) مع استخراج وتنزيل المرفقات الثنائية (PDF/XLSX/DOCX) ومنع تكرارها
   - مسح رموز QR من صورة عبر BarcodeDetector + التحقق من أمان الرابط (SSRF) + توليد بطاقة QR لكل مستند */
window.GoldUniversity = (() => {
  'use strict';

  const GMAIL_CFG_KEY = 'mizan_v76_gmail_cfg';
  const { escapeHtml, sanitizeUrl, normalizeArabic } = window.GoldCore;

  const ACCOUNTING_CATEGORIES_18 = [
    { id: 'fin_acc', name: 'المحاسبة المالية', track: 'beginner', kw: ['محاسبة مالية', 'قوائم مالية', 'ميزان المراجعة', 'قيد مزدوج', 'financial accounting'] },
    { id: 'mgmt_acc', name: 'المحاسبة الإدارية', track: 'intermediate', kw: ['محاسبة إدارية', 'موازنة', 'قرارات إدارية', 'بطاقة الأداء', 'management accounting'] },
    { id: 'cost_acc', name: 'محاسبة التكاليف', track: 'intermediate', kw: ['تكاليف', 'جمود التكاليف', 'انحرافات', 'تعادل', 'abc', 'cost accounting', 'cost stickiness'] },
    { id: 'tax_acc', name: 'المحاسبة الضريبية', track: 'intermediate', kw: ['ضريبة', 'ضرائب مؤجلة', 'قيمة مضافة', 'vat', 'ias 12', 'deferred tax'] },
    { id: 'audit', name: 'التدقيق والمراجعة', track: 'advanced', kw: ['تدقيق', 'مراجعة', 'رقابة داخلية', 'حوكمة', 'isa', 'auditing', 'iaasb'] },
    { id: 'ifrs', name: 'المعايير الدولية IFRS', track: 'advanced', kw: ['ifrs', 'القيمة العادلة', 'الاعتراف بالإيراد', 'عقود الإيجار', 'ifrs 15', 'ifrs 16', 'ifrs 13', 'ifrs 9', 'ifrs 18'] },
    { id: 'ias', name: 'المعايير الدولية IAS', track: 'intermediate', kw: ['ias', 'ias 2', 'ias 7', 'ias 16', 'ias 36', 'ias 37', 'مخصصات', 'إهلاك', 'هبوط'] },
    { id: 'ipsas', name: 'القطاع العام IPSAS', track: 'advanced', kw: ['ipsas', 'ipsasb', 'القطاع العام'] },
    { id: 'gov_acc', name: 'المحاسبة الحكومية', track: 'intermediate', kw: ['محاسبة حكومية', 'موازنة عامة', 'خزينة عامة', 'government accounting'] },
    { id: 'fin_analysis', name: 'التحليل المالي', track: 'intermediate', kw: ['تحليل مالي', 'نسب مالية', 'دوبونت', 'سيولة', 'ربحية', 'wacc', 'dcf', 'financial analysis'] },
    { id: 'bank_acc', name: 'المحاسبة المصرفية', track: 'advanced', kw: ['مصرفية', 'بنوك', 'بازل', 'ائتمان', 'banking', 'basel'] },
    { id: 'e_acc', name: 'المحاسبة الإلكترونية', track: 'beginner', kw: ['إلكترونية', 'نظم معلومات', 'erp', 'أمين', 'دليل الحسابات', 'ais'] },
    { id: 'forensic', name: 'المحاسبة القضائية', track: 'advanced', kw: ['قضائية', 'احتيال', 'غسل أموال', 'forensic', 'fraud'] },
    { id: 'zakat', name: 'الزكاة والضرائب', track: 'intermediate', kw: ['زكاة', 'وعاء زكوي', 'صكوك', 'مرابحة', 'aaoifi', 'socpa'] },
    { id: 'ethics', name: 'المعايير المهنية والأخلاقيات', track: 'beginner', kw: ['أخلاقيات', 'استقلالية', 'سلوك مهني', 'ifac', 'ethics'] },
    { id: 'laws', name: 'التشريعات والأنظمة', track: 'advanced', kw: ['قانون', 'تشريع', 'لائحة', 'شركات تجارية', 'sec', 'legislation'] },
    { id: 'theses', name: 'الأبحاث والرسائل الجامعية', track: 'advanced', kw: ['رسالة ماجستير', 'دكتوراه', 'دراسة تطبيقية', 'أثر', 'thesis', 'empirical'] },
    { id: 'cases', name: 'التطبيقات والحالات العملية', track: 'intermediate', kw: ['حالة عملية', 'تطبيق عملي', 'مسألة', 'مثال رقمي', 'case study'] }
  ];

  function autoClassifyAccountingDomain(title = '', text = '') {
    const hay = normalizeArabic(`${title} ${String(text || '').slice(0, 2200)}`);
    let best = ACCOUNTING_CATEGORIES_18[0];
    let bestScore = 0;
    for (const cat of ACCOUNTING_CATEGORIES_18) {
      let sc = 0;
      for (const kw of cat.kw) {
        if (hay.includes(normalizeArabic(kw))) sc += kw.length >= 6 ? 2 : 1;
      }
      if (sc > bestScore) { bestScore = sc; best = cat; }
    }
    return best;
  }

  const LEARNING_PATHS = [
    {
      id: 'beginner', title: 'مسار الأساسيات (المبتدئ)',
      desc: 'القيد المزدوج، القوائم المالية الأربع، المحاسبة الإلكترونية، وأخلاقيات المهنة.',
      goals: ['إتقان معادلة الميزانية والقيد المزدوج', 'قراءة قائمة الدخل والمركز المالي والتدفقات النقدية', 'توثيق القواعد المفاهيمية في ملاحظاتك الشخصية']
    },
    {
      id: 'intermediate', title: 'مسار المحاسب المحترف (المتوسط)',
      desc: 'التكاليف، المحاسبة الإدارية، IAS 2/12/16/36/37، التسويات البنكية، والتحليل المالي.',
      goals: ['دراسة معايير IAS 2 و IAS 16 و IAS 37 من المراجع الأصلية', 'مقارنة المعالجات المحاسبية عبر أداة مقارنة مرجعين', 'اجتياز اختبار معايير IAS بنسبة 80%']
    },
    {
      id: 'advanced', title: 'مسار الخبير والماجستير (المتقدم)',
      desc: 'IFRS 9/13/15/16/18، التدقيق والمراجعة، IPSAS، المحاسبة القضائية، وجمود التكاليف.',
      goals: ['تحليل جمود التكاليف والموازنات القائمة على المحركات', 'المقارنة المنهجية بين المعايير الدولية', 'بناء مكتبة موثقة بملفات PDF أصلية وتوثيق APA 7']
    }
  ];

  // ==================== Gmail OAuth 2.0 Read-Only Attachment Discovery & Binary Importer ====================
  function getGmailConfig() {
    try { return JSON.parse(localStorage.getItem(GMAIL_CFG_KEY) || '{}'); } catch { return {}; }
  }

  function saveGmailConfig(patch = {}) {
    const next = { ...getGmailConfig(), ...patch };
    try { localStorage.setItem(GMAIL_CFG_KEY, JSON.stringify(next)); } catch {}
    return next;
  }

  function buildGmailOAuthInfo() {
    return {
      scope: 'https://www.googleapis.com/auth/gmail.readonly',
      query: 'has:attachment (filename:pdf OR filename:xlsx OR filename:docx) (accounting OR IFRS OR IAS OR محاسبة OR ميزانية OR تدقيق)',
      note: 'لا يطلب التطبيق كلمة مرور Gmail أبداً؛ يستخدم OAuth 2.0 بأقل صلاحية قراءة فقط (gmail.readonly) دون إرسال أو حذف أو تعديل أي رسالة.'
    };
  }

  function decodeBase64UrlToArrayBuffer(b64url) {
    const b64 = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? b64 : b64 + '='.repeat(4 - (b64.length % 4));
    const bin = atob(pad);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8.buffer;
  }

  function collectAttachmentParts(part, out = []) {
    if (!part) return out;
    if (part.filename && part.body && part.body.attachmentId) {
      if (/\.(pdf|xlsx?|docx?|pptx?|csv|txt)$/i.test(part.filename)) {
        out.push({ filename: part.filename, mimeType: part.mimeType || '', size: Number(part.body.size) || 0, attachmentId: part.body.attachmentId });
      }
    }
    if (Array.isArray(part.parts)) part.parts.forEach((p) => collectAttachmentParts(p, out));
    return out;
  }

  async function searchGmailAccountingAttachments(accessToken, customQuery = '') {
    const tok = String(accessToken || '').trim();
    if (!tok) throw new Error('أدخل رمز وصول OAuth 2.0 (gmail.readonly) أولاً دون كلمة مرور.');
    const q = String(customQuery || buildGmailOAuthInfo().query).trim();
    const listUrl = `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10&q=${encodeURIComponent(q)}`;
    const r = await fetch(listUrl, { headers: { Authorization: `Bearer ${tok}` } });
    if (!r.ok) throw new Error(`تعذر الوصول إلى Gmail API (HTTP ${r.status}). تأكد من صلاحية gmail.readonly.`);
    const data = await r.json();
    const msgs = Array.isArray(data && data.messages) ? data.messages : [];
    const results = [];
    for (const m of msgs.slice(0, 8)) {
      const mr = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(m.id)}?format=full`, {
        headers: { Authorization: `Bearer ${tok}` }
      });
      if (!mr.ok) continue;
      const md = await mr.json();
      const hdrs = (md.payload && md.payload.headers) || [];
      const hVal = (n) => ((hdrs.find((x) => x.name.toLowerCase() === n.toLowerCase()) || {}).value) || '';
      const attachments = collectAttachmentParts(md.payload, []);
      results.push({
        id: `gm-${m.id}`,
        messageId: m.id,
        subject: hVal('Subject') || 'رسالة محاسبية',
        from: hVal('From') || 'مرسل غير محدد',
        date: hVal('Date') || '',
        attachments
      });
    }
    return results;
  }

  async function importGmailAttachmentBinary({ accessToken, messageId, attachmentId, filename, mimeType, from, subject, onUpdate = () => {} }) {
    const tok = String(accessToken || '').trim();
    if (!tok || !messageId || !attachmentId) throw new Error('بيانات مرفق Gmail غير مكتملة.');
    const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(attachmentId)}`;
    const r = await fetch(url, { headers: { Authorization: `Bearer ${tok}` } });
    if (!r.ok) throw new Error(`فشل تنزيل مرفق Gmail (HTTP ${r.status}).`);
    const data = await r.json();
    if (!data || !data.data) throw new Error('مرفق Gmail فارغ.');
    const buffer = decodeBase64UrlToArrayBuffer(data.data);
    return await window.GoldBinaryDownloader.archiveVerifiedBinary({
      buffer,
      filename: filename || `${subject || 'gmail-doc'}.pdf`,
      mime: mimeType || '',
      sourceUrl: '',
      sourceName: `Gmail (${String(from || '').slice(0, 32)})`,
      author: from || 'Gmail',
      onUpdate
    });
  }

  // ==================== QR Smart Linking & Native BarcodeDetector Image Scan ====================
  function buildDocumentQrSvgDataUrl(docUrlOrId) {
    const txt = escapeHtml(String(docUrlOrId || 'AL-MIZAN').slice(0, 48));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="84" viewBox="0 0 260 84"><rect width="260" height="84" rx="12" fill="#0D1B2A" stroke="#C59B38" stroke-width="2"/><text x="130" y="34" text-anchor="middle" fill="#F5D993" font-family="Tahoma,sans-serif" font-size="13" font-weight="bold">الميزان المحاسبي — بطاقة QR</text><text x="130" y="58" text-anchor="middle" fill="#CBD5E1" font-family="monospace" font-size="10">${txt}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function validateQrImportUrl(rawText) {
    const safe = sanitizeUrl(rawText);
    if (!safe) return { ok: false, error: 'رمز QR لا يحتوي على رابط https:// صالح.' };
    if (window.GoldBinaryDownloader) {
      const check = window.GoldBinaryDownloader.isSafeExternalUrl(safe);
      if (!check.ok) return { ok: false, error: check.reason };
    }
    return { ok: true, url: safe };
  }

  async function scanQrFromImageFile(file) {
    if (!file || !file.type || !file.type.startsWith('image/')) throw new Error('اختر صورة صالحة تحتوي على رمز QR.');
    if (typeof window.BarcodeDetector !== 'function') {
      throw new Error('متصفح/WebView الجهاز لا يدعم BarcodeDetector تلقائياً — الصق الرابط يدوياً في الحقل أعلاه للتحقق والاستيراد.');
    }
    const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
    const bmp = await createImageBitmap(file);
    try {
      const codes = await detector.detect(bmp);
      if (!codes || !codes.length || !codes[0].rawValue) throw new Error('لم يتم العثور على رمز QR واضح داخل الصورة.');
      return codes[0].rawValue;
    } finally {
      if (bmp && typeof bmp.close === 'function') bmp.close();
    }
  }


  // ==================== استيراد ملفات ومستندات من مستودع GitHub (المحوران 3 و10) ====================
  async function listGitHubRepoDocuments(repoSlug, path = '', token = '') {
    const clean = String(repoSlug || '').trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\/+$/, '');
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(clean)) {
      throw new Error('أدخل اسم المستودع بصيغة owner/repo (مثال: jamalkatrib88-source/Economic).');
    }
    const apiUrl = `https://api.github.com/repos/${clean}/contents/${String(path || '').replace(/^\/+/, '')}`;
    const headers = { Accept: 'application/vnd.github+json' };
    if (token && token.trim()) headers.Authorization = `Bearer ${token.trim()}`;
    const r = await fetch(apiUrl, { headers });
    if (!r.ok) throw new Error(`تعذر الوصول إلى مستودع GitHub (HTTP ${r.status}).`);
    const items = await r.json();
    if (!Array.isArray(items)) return [];
    return items
      .filter((it) => it && it.type === 'file' && /\.(pdf|md|txt|csv|docx?|xlsx?|pptx?|epub|html|json)$/i.test(it.name || ''))
      .map((it) => ({
        name: it.name,
        size: Number(it.size) || 0,
        downloadUrl: it.download_url || '',
        htmlUrl: it.html_url || '',
        repo: clean
      }));
  }

  // ==================== وضع التعلم الذاتي من مكتبتي (Learn From My Library — المحور 7) ====================
  function buildLearnFromBookPlan(article) {
    if (!article) return null;
    const body = String(article.body || '');
    const headings = [];
    body.split('\n').forEach((ln) => {
      const m = ln.match(/^#{1,3}\s+(.+)$/);
      if (m && m[1].trim().length >= 4) headings.push(m[1].trim());
    });
    const paras = body.split(/\n\n+/).map((p) => p.replace(/^#+\s*/, '').trim()).filter((p) => p.length >= 65);
    const units = (headings.length ? headings.slice(0, 6) : paras.slice(0, 5).map((p, i) => `المحور ${i + 1}: ${p.slice(0, 48)}…`)).map((h, i) => ({
      day: i + 1,
      title: h,
      excerpt: paras[i] ? paras[i].slice(0, 220) : ''
    }));
    const flashcards = paras.slice(0, 5).map((p, i) => ({
      q: `ما القاعدة أو الفكرة المحورية في النقطة (${i + 1}) من «${String(article.title || '').slice(0, 45)}»؟`,
      a: p.slice(0, 240)
    }));
    return {
      articleId: article.id,
      title: article.title || 'مرجع دراسي',
      category: article.category || 'المحاسبة',
      estimatedDays: Math.max(1, units.length),
      units,
      flashcards
    };
  }

  return {
    ACCOUNTING_CATEGORIES_18,
    LEARNING_PATHS,
    autoClassifyAccountingDomain,
    getGmailConfig,
    saveGmailConfig,
    buildGmailOAuthInfo,
    decodeBase64UrlToArrayBuffer,
    searchGmailAccountingAttachments,
    importGmailAttachmentBinary,
    buildDocumentQrSvgDataUrl,
    validateQrImportUrl,
    scanQrFromImageFile,
    listGitHubRepoDocuments,
    buildLearnFromBookPlan
  };
})();
