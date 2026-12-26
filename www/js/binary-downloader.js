/* محرك تنزيل الملفات الأصلية الثنائية والتحقق التشفيري AL-MIZAN V77.0 (Phase 2 — Universal Acquisition Engine):
   - ينزّل الملف الأصلي Binary لجميع الصيغ المدعومة (PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, EPUB, ZIP, TXT, CSV, HTML, Images)
   - يرفض فوراً أي صفحة HTML أو رسالة خطأ أو تسجيل دخول بدلاً من ملف ثنائي
   - يتحقق من HTTP Status + MIME Type + Magic Bytes + الحجم الفعلي + بصمة SHA-256 لكشف التكرار
   - يدعم التنزيل المتدفق Streaming + استكمال الانقطاع الفعلي عبر HTTP Range (206) + Retry & Exponential Backoff
   - يدعم CapacitorHttp الأصيل على أندرويد لتنزيل الملفات الثنائية دون حظر CORS
   - يحتفظ بالملف الأصلي كما هو في STORES.RAW_FILES ويُنشئ نسخة نصية مفهرسة منفصلة في STORES.SAVED */
window.GoldBinaryDownloader = (() => {
  'use strict';

  const QUEUE_KEY = 'mizan_v76_download_jobs';
  const HASH_MAP_KEY = 'mizan_v76_sha256_index';
  const MAX_BINARY_BYTES = 35 * 1024 * 1024;
  const { STORES, put, get, sanitizeUrl, escapeHtml } = window.GoldCore;

  const STATUS = {
    PENDING: 'Pending',
    DOWNLOADING: 'Downloading',
    DOWNLOADED: 'Downloaded',
    VALIDATING: 'Validating',
    PROCESSING: 'Processing',
    INDEXED: 'Indexed',
    FAILED: 'Failed'
  };

  const POLICY_KEY = 'mizan_v78_dl_policy';
  const DEFAULT_POLICY = { maxSizeMB: 35, timeoutSec: 24, maxRetries: 2, maxConcurrent: 3, wifiOnly: false };

  function getDownloadPolicy() {
    try {
      const p = JSON.parse(localStorage.getItem(POLICY_KEY) || '{}');
      return {
        maxSizeMB: Math.max(5, Math.min(80, Number(p.maxSizeMB) || DEFAULT_POLICY.maxSizeMB)),
        timeoutSec: Math.max(8, Math.min(60, Number(p.timeoutSec) || DEFAULT_POLICY.timeoutSec)),
        maxRetries: Math.max(0, Math.min(5, Number(p.maxRetries ?? DEFAULT_POLICY.maxRetries))),
        maxConcurrent: Math.max(1, Math.min(6, Number(p.maxConcurrent) || DEFAULT_POLICY.maxConcurrent)),
        wifiOnly: Boolean(p.wifiOnly)
      };
    } catch { return { ...DEFAULT_POLICY }; }
  }


  // #42 فحص نوع الشبكة لحماية باقة الجوال عند تفعيل خيار «Wi-Fi فقط»
  function isCellularConnection() {
    try {
      const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (!conn) return false;
      const t = String(conn.type || '').toLowerCase();
      return t === 'cellular' || t === 'wimax';
    } catch { return false; }
  }

  // #41 استرجاع واستكمال قائمة التنزيلات المعلّقة أو الفاشلة بعد إعادة فتح التطبيق
  function getPendingOrFailedJobs() {
    return loadJobs().filter((j) => j && j.url && (j.status === STATUS.PENDING || j.status === STATUS.FAILED));
  }

  async function resumePendingQueue(onUpdate = () => {}) {
    const pending = getPendingOrFailedJobs();
    if (!pending.length) return { total: 0, ok: 0, failed: 0 };
    let ok = 0, failed = 0;
    for (const j of pending.slice(0, 10)) {
      const res = await downloadAndArchiveDocument({
        url: j.url, title: j.title, sourceName: j.sourceName || 'استكمال قائمة الانتظار', expectedKind: 'auto', onUpdate
      });
      if (res && res.ok) ok++;
      else failed++;
    }
    return { total: pending.length, ok, failed };
  }

  function saveDownloadPolicy(patch = {}) {
    const next = { ...getDownloadPolicy(), ...patch };
    try { localStorage.setItem(POLICY_KEY, JSON.stringify(next)); } catch {}
    return next;
  }

  // سجل الموصلات القابل للتوسع (Modular Connector Hub — المحوران 1 و10)
  const CONNECTOR_REGISTRY = [
    { id: 'google_web', name: 'Google Web & Scholar', type: 'search_api', auth: 'Serper/SerpApi/Gemini' },
    { id: 'google_books', name: 'Google Books API', type: 'rest_api', auth: 'none' },
    { id: 'internet_archive', name: 'Internet Archive (PDF)', type: 'rest_api', auth: 'none' },
    { id: 'doab', name: 'DOAB Open Books', type: 'rest_api', auth: 'none' },
    { id: 'worldbank', name: 'World Bank Documents', type: 'rest_api', auth: 'none' },
    { id: 'openalex', name: 'OpenAlex Scholarly Graph', type: 'rest_api', auth: 'none' },
    { id: 'crossref', name: 'Crossref DOI', type: 'doi_api', auth: 'none' },
    { id: 'doaj', name: 'DOAJ Journals', type: 'rest_api', auth: 'none' },
    { id: 'hal', name: 'HAL Open Archive', type: 'oai_rest', auth: 'none' },
    { id: 'arxiv', name: 'arXiv Econ/Finance', type: 'atom_api', auth: 'none' },
    { id: 'openaire', name: 'OpenAIRE Research', type: 'oai_rest', auth: 'none' },
    { id: 'gmail_oauth', name: 'Gmail Attachments', type: 'oauth2_readonly', auth: 'gmail.readonly' },
    { id: 'github_repo', name: 'GitHub Repository Files', type: 'rest_api', auth: 'optional_pat' },
    { id: 'direct_url', name: 'Direct Binary & Webpage Extractor', type: 'http_stream', auth: 'none' }
  ];

  function registerConnector(def) {
    if (!def || !def.id || !def.name) return false;
    const idx = CONNECTOR_REGISTRY.findIndex((c) => c.id === def.id);
    if (idx >= 0) CONNECTOR_REGISTRY[idx] = { ...CONNECTOR_REGISTRY[idx], ...def };
    else CONNECTOR_REGISTRY.push(def);
    return true;
  }

  // فحص أمان الأرشيفات المضغوطة (ZIP / DOCX / XLSX / PPTX / EPUB) ضد Path Traversal و ZIP Bomb!
  function validateZipArchiveSafety(arrayBuffer, opts = {}) {
    const maxEntries = Number(opts.maxEntries) || 600;
    const maxRatio = Number(opts.maxRatio) || 120;
    const maxUncompressed = Number(opts.maxUncompressedBytes) || (150 * 1024 * 1024);
    const u8 = new Uint8Array(arrayBuffer);
    if (u8.length < 22) return { ok: false, reason: 'أرشيف مضغوط قصير أو تالف.' };
    const dv = new DataView(arrayBuffer);
    let entries = 0, totalComp = 0, totalUncomp = 0;
    const dec = new TextDecoder('utf-8', { fatal: false });
    // مسح ترويسات Local File Header (0x04034b50) لاكتشاف ../ والمسارات المطلقة ونسبة الضغط الشاذة
    for (let i = 0; i <= u8.length - 30; i++) {
      if (u8[i] === 0x50 && u8[i + 1] === 0x4B && u8[i + 2] === 0x03 && u8[i + 3] === 0x04) {
        entries++;
        if (entries > maxEntries) return { ok: false, reason: `رفض أمني: الأرشيف يحتوي أكثر من ${maxEntries} ملف (اشتباه ZIP Bomb).` };
        const compSize = dv.getUint32(i + 18, true);
        const uncompSize = dv.getUint32(i + 22, true);
        const nameLen = dv.getUint16(i + 26, true);
        totalComp += compSize;
        totalUncomp += uncompSize;
        if (totalUncomp > maxUncompressed) return { ok: false, reason: 'رفض أمني: الحجم بعد فك الضغط يتجاوز 150 MB (حماية ZIP Bomb).' };
        if (i + 30 + nameLen <= u8.length) {
          const fname = dec.decode(u8.slice(i + 30, i + 30 + nameLen));
          if (fname.includes('..') || fname.startsWith('/') || fname.startsWith('\\') || /^[A-Za-z]:/.test(fname)) {
            return { ok: false, reason: `رفض أمني (Path Traversal): مسار ملف غير آمن داخل الأرشيف (${fname.slice(0, 40)}).` };
          }
        }
        i += 29 + nameLen;
      }
    }
    if (totalComp > 1024 && (totalUncomp / totalComp) > maxRatio) {
      return { ok: false, reason: `رفض أمني: نسبة ضغط شاذة (${Math.round(totalUncomp / totalComp)}x — حماية ZIP Bomb).` };
    }
    return { ok: true, entries, totalUncomp };
  }

  // اكتشاف روابط المستندات الأصلية (PDF/DOCX/XLSX/PPTX/EPUB/ZIP) من داخل أي صفحة ويب (المحور 3.2)
  async function discoverDocumentLinksFromPage(pageUrl) {
    const check = isSafeExternalUrl(pageUrl);
    if (!check.ok) throw new Error(check.reason);
    let htmlStr = '';
    try {
      const r = await fetch(check.url, { redirect: 'follow' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      htmlStr = await r.text();
    } catch {
      const cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp;
      if (cap && typeof cap.get === 'function') {
        const res = await cap.get({ url: check.url, connectTimeout: 9000, readTimeout: 15000 });
        if (res && res.status >= 200 && res.status < 300) htmlStr = String(res.data || '');
      }
    }
    if (!htmlStr || htmlStr.length < 40) throw new Error('تعذر قراءة صفحة الويب لاستخراج روابط المستندات.');
    const doc = new DOMParser().parseFromString(htmlStr, 'text/html');
    const seen = new Set();
    const found = [];
    doc.querySelectorAll('a[href]').forEach((a) => {
      const rawHref = (a.getAttribute('href') || '').trim();
      if (!rawHref || rawHref.startsWith('#') || /^javascript:/i.test(rawHref)) return;
      try {
        const abs = new URL(rawHref, check.url).href;
        if (!/\.(pdf|docx?|xlsx?|pptx?|epub|csv|zip)(\?|#|$)/i.test(abs)) return;
        const safeChk = isSafeExternalUrl(abs);
        if (!safeChk.ok || seen.has(safeChk.url)) return;
        seen.add(safeChk.url);
        const ext = (abs.split('?')[0].match(/\.([a-z0-9]+)$/i) || ['', 'file'])[1].toUpperCase();
        const label = (a.textContent || '').replace(/\s+/g, ' ').trim() || abs.split('/').pop().split('?')[0];
        found.push({ url: safeChk.url, title: label.slice(0, 90), ext });
      } catch {}
    });
    return found.slice(0, 30);
  }

  // التنزيل مع دعم المصادر البديلة عند فشل المصدر الأول (المحور 1.5)
  async function downloadWithFallbackSources({ urls = [], title, sourceName = 'مصدر متعدد', expectedKind = 'auto', onUpdate = () => {} }) {
    const list = (Array.isArray(urls) ? urls : [urls]).filter(Boolean);
    let lastRes = { ok: false, error: 'لا توجد روابط صالحة للتنزيل.' };
    for (let i = 0; i < list.length; i++) {
      lastRes = await downloadAndArchiveDocument({
        url: list[i], title, sourceName: i === 0 ? sourceName : `${sourceName} (بديل ${i})`,
        expectedKind, onUpdate
      });
      if (lastRes.ok) return lastRes;
    }
    return lastRes;
  }

  const OFFICIAL_AUTHORITY_HOSTS = [
    'ifrs.org', 'iasplus.com', 'ipsasb.org', 'ifac.org', 'iaasb.org',
    'aicpa-cima.com', 'fasb.org', 'sec.gov', 'oecd.org', 'worldbank.org', 'imf.org'
  ];

  const SUPPORTED_FORMATS = [
    'pdf', 'pdf/a', 'doc', 'docx', 'odt', 'rtf', 'txt', 'md', 'html', 'epub',
    'mobi', 'xls', 'xlsx', 'ods', 'csv', 'ppt', 'pptx', 'odp', 'xml', 'json',
    'zip', 'jpg', 'jpeg', 'png', 'tiff', 'webp'
  ];

  function classifyAccessKind(url, contentType = '', signature = '') {
    const u = String(url || '').toLowerCase();
    if (signature === 'pdf' || /\.pdf(\?|#|$)/i.test(u)) return 'original_binary_pdf';
    if (signature === 'zip_office' || signature === 'ole_office') return 'original_office_binary';
    if (/login|signin|sso|paywall|subscribe|checkout/i.test(u)) return 'login_or_subscription';
    if (contentType.includes('text/html')) return 'viewer_or_html_page';
    return 'reference_link';
  }

  function detectFileSignature(u8) {
    if (!u8 || u8.length < 4) return 'unknown';
    const b0 = u8[0], b1 = u8[1], b2 = u8[2], b3 = u8[3];
    if (b0 === 0x25 && b1 === 0x50 && b2 === 0x44 && b3 === 0x46) return 'pdf';
    if (b0 === 0x50 && b1 === 0x4B && (b2 === 0x03 || b2 === 0x05 || b2 === 0x07)) return 'zip_office';
    if (b0 === 0xD0 && b1 === 0xCF && b2 === 0x11 && b3 === 0xE0) return 'ole_office';
    if (b0 === 0x89 && b1 === 0x50 && b2 === 0x4E && b3 === 0x47) return 'png';
    if (b0 === 0xFF && b1 === 0xD8 && b2 === 0xFF) return 'jpg';
    if (b0 === 0x52 && b1 === 0x49 && b2 === 0x46 && b3 === 0x46 && u8.length >= 12 && u8[8] === 0x57 && u8[9] === 0x45) return 'webp';
    if ((b0 === 0x49 && b1 === 0x49 && b2 === 0x2A && b3 === 0x00) || (b0 === 0x4D && b1 === 0x4D && b2 === 0x00 && b3 === 0x2A)) return 'tiff';
    const headTxt = new TextDecoder('utf-8', { fatal: false }).decode(u8.slice(0, 260)).trim().toLowerCase();
    if (headTxt.startsWith('<!doctype html') || headTxt.startsWith('<html') || headTxt.includes('<head>') || (headTxt.includes('<form') && /login|sign\s*in|password|تسجيل الدخول/.test(headTxt))) {
      return 'html';
    }
    if (headTxt.startsWith('{') || headTxt.startsWith('[')) return 'json';
    if (headTxt.startsWith('<?xml')) return 'xml';
    return 'text_or_other';
  }

  function scoreFileIntegrity({ byteLength = 0, signature = 'unknown', hasText = false, isDuplicate = false, isHtmlTrap = false }) {
    let score = 100;
    const reasons = [];
    if (isHtmlTrap || signature === 'html') { score -= 85; reasons.push('استجابة HTML بدلاً من ملف ثنائي'); }
    if (byteLength < 64) { score -= 70; reasons.push('ملف فارغ أو شديد الصغر'); }
    if (signature === 'unknown') { score -= 25; reasons.push('توقيع ثنائي غير معروف'); }
    if (!hasText) { score -= 10; reasons.push('لم يُستخرج نص قابل للبحث بعد (يحتاج OCR أو فحص)'); }
    if (isDuplicate) { score -= 10; reasons.push('نسخة مكررة وفق بصمة SHA-256'); }
    return { score: Math.max(0, score), reasons };
  }

  async function computeSha256(arrayBuffer) {
    try {
      if (window.crypto && window.crypto.subtle) {
        const digest = await window.crypto.subtle.digest('SHA-256', arrayBuffer);
        return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch {}
    const u8 = new Uint8Array(arrayBuffer);
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let i = 0; i < u8.length; i += Math.max(1, Math.floor(u8.length / 4096))) {
      h1 = Math.imul(h1 ^ u8[i], 16777619) >>> 0;
      h2 = Math.imul(h2 ^ (u8[i] + i), 2246822519) >>> 0;
    }
    return 'fnv-' + h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
  }

  function isSafeExternalUrl(rawUrl) {
    const safe = sanitizeUrl(rawUrl);
    if (!safe) return { ok: false, reason: 'رابط غير صالح أو غير آمن (يُسمح بـ http/https فقط).' };
    try {
      const u = new URL(safe);
      const h = u.hostname.toLowerCase();
      if (/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|localhost$|::1$|169\.254\.)/.test(h)) {
        return { ok: false, reason: 'تم حظر الرابط لأسباب أمنية (عنوان شبكة داخلية — SSRF Protection).' };
      }
      return { ok: true, url: safe };
    } catch {
      return { ok: false, reason: 'تعذر تحليل بنية الرابط.' };
    }
  }

  function loadJobs() {
    try {
      const arr = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function saveJobs(jobs) {
    try { localStorage.setItem(QUEUE_KEY, JSON.stringify((jobs || []).slice(0, 60))); } catch {}
  }

  function loadHashIndex() {
    try { return JSON.parse(localStorage.getItem(HASH_MAP_KEY) || '{}'); } catch { return {}; }
  }

  function saveHashIndex(map) {
    try { localStorage.setItem(HASH_MAP_KEY, JSON.stringify(map)); } catch {}
  }

  function upsertJob(job) {
    const list = loadJobs();
    const idx = list.findIndex((j) => j.id === job.id);
    if (idx >= 0) list[idx] = { ...list[idx], ...job, updatedAt: Date.now() };
    else list.unshift({ ...job, createdAt: Date.now(), updatedAt: Date.now() });
    saveJobs(list);
    return list[0];
  }

  // استكمال التنزيل المنقطع عبر HTTP Range (206 Partial Content)
  async function fetchWithRangeResume(url, partialBuffer = null, timeoutMs = 22000) {
    const headers = {};
    if (partialBuffer && partialBuffer.byteLength > 0) {
      headers['Range'] = `bytes=${partialBuffer.byteLength}-`;
    }
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const resp = await fetch(url, { method: 'GET', redirect: 'follow', headers, signal: ctrl.signal });
      if (resp.status === 206 && partialBuffer) {
        const tail = await resp.arrayBuffer();
        const combined = new Uint8Array(partialBuffer.byteLength + tail.byteLength);
        combined.set(new Uint8Array(partialBuffer), 0);
        combined.set(new Uint8Array(tail), partialBuffer.byteLength);
        return { resp, buffer: combined.buffer, resumed: true };
      }
      const buf = await resp.arrayBuffer();
      return { resp, buffer: buf, resumed: false };
    } finally {
      clearTimeout(tm);
    }
  }

  // بديل CapacitorHttp الأصيل على أندرويد لتجاوز قيود CORS عند تنزيل الملفات الثنائية
  async function fetchNativeBinaryFallback(url) {
    try {
      const cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp;
      const isNative = Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
      if (!isNative || !cap || typeof cap.get !== 'function') return null;
      const res = await cap.get({ url, responseType: 'blob', connectTimeout: 12000, readTimeout: 30000 });
      if (!res || res.status < 200 || res.status >= 300 || typeof res.data !== 'string' || res.data.length < 40) return null;
      const b64 = res.data.replace(/^data:[^,]+,/, '');
      const binStr = atob(b64);
      if (binStr.length > MAX_BINARY_BYTES) throw new Error('حجم الملف يتجاوز 35 MB.');
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
      const ct = String((res.headers && (res.headers['content-type'] || res.headers['Content-Type'])) || '');
      return { buffer: bytes.buffer, contentType: ct.toLowerCase(), status: res.status, finalUrl: res.url || url };
    } catch { return null; }
  }

  function inferExtension(url, signature, contentType = '') {
    const clean = String(url || '').split('?')[0].split('#')[0].toLowerCase();
    const m = clean.match(/\.([a-z0-9]{2,5})$/);
    if (signature === 'pdf') return 'pdf';
    if (signature === 'png') return 'png';
    if (signature === 'jpg') return 'jpg';
    if (signature === 'webp') return 'webp';
    if (signature === 'zip_office') {
      if (m && ['docx', 'xlsx', 'pptx', 'epub', 'odt', 'ods', 'odp', 'zip'].includes(m[1])) return m[1];
      if (contentType.includes('wordprocessingml')) return 'docx';
      if (contentType.includes('spreadsheetml')) return 'xlsx';
      if (contentType.includes('presentationml')) return 'pptx';
      if (contentType.includes('epub')) return 'epub';
      return 'zip';
    }
    if (signature === 'ole_office') return (m && ['doc', 'xls', 'ppt'].includes(m[1])) ? m[1] : 'doc';
    if (m && SUPPORTED_FORMATS.includes(m[1])) return m[1];
    return signature === 'json' ? 'json' : (signature === 'xml' ? 'xml' : 'txt');
  }

  // تنزيل ثنائي متدفق مع استكمال HTTP Range عند الانقطاع + بديل CapacitorHttp + التحقق الصارم
  async function fetchBinaryVerified(url, { expectedKind = 'auto', onProgress = () => {}, maxRetries = null } = {}) {
    const pol = getDownloadPolicy();
    const effMaxBytes = pol.maxSizeMB * 1024 * 1024;
    const effTimeout = pol.timeoutSec * 1000;
    const effRetries = maxRetries === null ? pol.maxRetries : maxRetries;
    const check = isSafeExternalUrl(url);
    if (!check.ok) throw new Error(check.reason);

    let lastErr = '';
    let partialChunks = [];
    let partialBytes = 0;

    for (let attempt = 0; attempt <= effRetries; attempt++) {
      try {
        let buf = null, contentType = '', finalUrl = check.url, resumed = false;

        if (partialBytes > 0) {
          const prevMerged = new Uint8Array(partialBytes);
          let o = 0;
          for (const c of partialChunks) { prevMerged.set(c, o); o += c.byteLength; }
          const rRange = await fetchWithRangeResume(check.url, prevMerged.buffer, effTimeout);
          if (rRange.resp.status === 401 || rRange.resp.status === 403) throw new Error(`الموقع يتطلب تسجيل دخول أو اشتراكاً (HTTP ${rRange.resp.status}) — لا يتم تجاوز الحماية.`);
          if (!rRange.resp.ok && rRange.resp.status !== 206) throw new Error(`رفض المصدر الطلب (HTTP ${rRange.resp.status}).`);
          buf = rRange.buffer;
          contentType = String(rRange.resp.headers.get('content-type') || '').toLowerCase();
          finalUrl = rRange.resp.url || check.url;
          resumed = rRange.resumed;
          onProgress(98, buf.byteLength, buf.byteLength);
        } else {
          let resp;
          try {
            const ctrl = new AbortController();
            const tm = setTimeout(() => ctrl.abort(), effTimeout);
            try { resp = await fetch(check.url, { method: 'GET', redirect: 'follow', signal: ctrl.signal }); }
            finally { clearTimeout(tm); }
          } catch (fetchErr) {
            const nat = await fetchNativeBinaryFallback(check.url);
            if (nat) {
              buf = nat.buffer; contentType = nat.contentType; finalUrl = nat.finalUrl;
              onProgress(95, buf.byteLength, buf.byteLength);
            } else {
              throw fetchErr;
            }
          }

          if (!buf && resp) {
            if (resp.status === 401 || resp.status === 403) throw new Error(`الموقع يتطلب تسجيل دخول أو اشتراكاً (HTTP ${resp.status}) — لا يتم تجاوز الحماية.`);
            if (resp.status === 404) throw new Error('الملف غير موجود على المصدر (HTTP 404).');
            if (!resp.ok) throw new Error(`رفض المصدر الطلب (HTTP ${resp.status}).`);

            contentType = String(resp.headers.get('content-type') || '').toLowerCase();
            finalUrl = resp.url || check.url;
            const totalBytes = Number(resp.headers.get('content-length') || 0);
            if (totalBytes > effMaxBytes) throw new Error(`حجم الملف (${(totalBytes / 1048576).toFixed(1)} MB) يتجاوز الحد الآمن (35 MB).`);

            if (resp.body && typeof resp.body.getReader === 'function') {
              const reader = resp.body.getReader();
              partialChunks = []; partialBytes = 0;
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (value) {
                  partialChunks.push(value);
                  partialBytes += value.byteLength;
                  if (partialBytes > effMaxBytes) throw new Error('تجاوز حجم البث الحد الآمن (35 MB).');
                  onProgress(totalBytes > 0 ? Math.min(99, Math.round((partialBytes / totalBytes) * 100)) : 50, partialBytes, totalBytes);
                }
              }
              const merged = new Uint8Array(partialBytes);
              let off = 0;
              for (const ch of partialChunks) { merged.set(ch, off); off += ch.byteLength; }
              buf = merged.buffer;
            } else {
              buf = await resp.arrayBuffer();
              onProgress(95, buf.byteLength, buf.byteLength);
            }
          }
        }

        if (!buf || buf.byteLength < 64) throw new Error('الملف المستلم فارغ أو تالف (أقل من 64 بايت).');

        const u8 = new Uint8Array(buf);
        const sig = detectFileSignature(u8);
        const isHtmlResponse = sig === 'html' || contentType.includes('text/html');

        // الشرط الإلزامي غير القابل للتنازل: منع اعتبار صفحة HTML ملف PDF أو مستند أوفيس!
        if ((expectedKind === 'pdf' || (expectedKind === 'auto' && /\.pdf(\?|#|$)/i.test(check.url))) && isHtmlResponse) {
          throw new Error('أعاد الرابط صفحة HTML (معاينة أو تسجيل دخول) بدلاً من ملف PDF أصلي — تم الرفض لحماية المكتبة.');
        }
        if (expectedKind === 'pdf' && sig !== 'pdf') {
          throw new Error(`توقيع الملف لا يطابق PDF (%PDF-) — التوقيع الفعلي المكتشف: ${sig}.`);
        }
        if (expectedKind === 'office' && sig !== 'zip_office' && sig !== 'ole_office') {
          throw new Error(`توقيع الملف لا يطابق مستند Office (DOCX/XLSX/PPTX) — الفعلي: ${sig}.`);
        }

        const ext = inferExtension(finalUrl, sig, contentType);
        const sha256 = await computeSha256(buf);
        const accessKind = classifyAccessKind(finalUrl, contentType, sig);
        return { buffer: buf, byteLength: buf.byteLength, contentType, signature: sig, ext, sha256, finalUrl, accessKind, resumed };
      } catch (err) {
        lastErr = err && err.message ? err.message : String(err);
        if (/تسجيل دخول|اشتراك|HTTP 401|HTTP 403|HTTP 404|صفحة HTML|توقيع الملف|35 MB/.test(lastErr)) throw new Error(lastErr);
        if (attempt < effRetries) await new Promise((r) => setTimeout(r, 700 * Math.pow(2, attempt)));
      }
    }
    throw new Error(lastErr || 'تعذر تنزيل الملف الأصلي من المصدر.');
  }

  // حفظ ملف ثنائي جاهز (من رابط أو Gmail أو QR) + فحص SHA-256 + فصل النسخة الأصلية عن النسخة المعالجة والمفهرسة!
  async function archiveVerifiedBinary({ buffer, filename, mime = '', sourceUrl = '', sourceName = 'استيراد مباشر', author = '', year = '', expectedKind = 'auto', onUpdate = () => {} }) {
    const jobId = 'dl-' + Date.now() + '-' + Math.floor(Math.random() * 999);
    const u8 = new Uint8Array(buffer);
    const sig = detectFileSignature(u8);
    const ext = inferExtension(filename || sourceUrl, sig, mime);
    const sha256 = await computeSha256(buffer);
    const cleanTitle = String(filename || 'مستند محاسبي').replace(/\.[^.]+$/, '').slice(0, 90);

    const job = upsertJob({
      id: jobId, title: cleanTitle, url: sourceUrl, sourceName,
      fileType: ext.toUpperCase(), sizeBytes: buffer.byteLength, progress: 100,
      status: STATUS.VALIDATING, integrity: 'جاري فحص SHA-256...', textStatus: 'قيد المعالجة', ocrStatus: '—', error: ''
    });
    onUpdate(job);

    if (buffer.byteLength < 64) {
      const fail = upsertJob({ id: jobId, status: STATUS.FAILED, integrity: 'فشل', error: 'الملف فارغ أو تالف (< 64 بايت).' });
      onUpdate(fail);
      return { ok: false, error: fail.error, job: fail };
    }

    if (sig === 'zip_office') {
      const zSafe = validateZipArchiveSafety(buffer);
      if (!zSafe.ok) {
        const zFail = upsertJob({ id: jobId, status: STATUS.FAILED, integrity: 'حظر أمني', error: zSafe.reason });
        onUpdate(zFail);
        return { ok: false, error: zFail.error, job: zFail };
      }
    }
    const hashIdx = loadHashIndex();
    if (hashIdx[sha256]) {
      const dup = upsertJob({
        id: jobId, status: STATUS.INDEXED, integrity: `مكرر مطابق (${sha256.slice(0, 12)}…)`,
        textStatus: 'موجود مسبقاً', sha256, rawFileId: hashIdx[sha256], error: ''
      });
      onUpdate(dup);
      return { ok: true, duplicate: true, sha256, rawFileId: hashIdx[sha256], job: dup };
    }

    // 1. حفظ النسخة الأصلية Binary دون أي تعديل في STORES.RAW_FILES
    const rawId = `raw-${jobId}`;
    const safeName = `${cleanTitle}.${ext}`;
    let fsPath = null;
    if (window.GoldVault.NativeBinFS && window.GoldVault.NativeBinFS.isAvailable()) {
      fsPath = await window.GoldVault.NativeBinFS.writeBinary(rawId, buffer).catch(() => null);
    }
    await put(STORES.RAW_FILES, {
      id: rawId, name: safeName, mime: mime || (ext === 'pdf' ? 'application/pdf' : 'application/octet-stream'),
      size: buffer.byteLength, sha256, sourceUrl, signature: sig,
      fsPath: fsPath || undefined, data: fsPath ? null : buffer, createdAt: Date.now()
    });
    hashIdx[sha256] = rawId;
    saveHashIndex(hashIdx);

    // 2. معالجة وفهرسة منفصلة لاستخراج النص والتصنيف الهرمي (18 مجالاً) دون المساس بالأصل
    upsertJob({ id: jobId, status: STATUS.PROCESSING, textStatus: 'جاري استخراج النص...' });
    let extractedBody = '';
    let pageCount = 0;
    let ocrNote = 'غير مطلوب';

    try {
      if (window.GoldImporters && window.GoldImporters.importAnyDocument && ['pdf', 'docx', 'epub', 'txt', 'md', 'csv', 'html', 'rtf'].includes(ext)) {
        const fakeFile = new File([buffer], safeName, { type: mime || (ext === 'pdf' ? 'application/pdf' : 'text/plain') });
        const parsed = await window.GoldImporters.importAnyDocument(fakeFile, { start: 1, end: 40 });
        if (parsed && Array.isArray(parsed.chapters) && parsed.chapters.length) {
          extractedBody = parsed.chapters.map((c) => c.body || '').join('\n\n');
          pageCount = (extractedBody.match(/##\s*صفحة\s+\d+/g) || []).length || parsed.chapters.length;
          if (/OCR/i.test(String(parsed.method || ''))) ocrNote = 'تم عبر OCR ✓';
        }
      }
    } catch {}

    const integrityEval = scoreFileIntegrity({ byteLength: buffer.byteLength, signature: sig, hasText: extractedBody.length >= 60 });
    const hier = (window.GoldEncyclopedia && window.GoldEncyclopedia.classifyHierarchy)
      ? window.GoldEncyclopedia.classifyHierarchy({ title: cleanTitle, body: extractedBody, isFullBook: ext === 'pdf' || ext === 'epub' })
      : { domainId: 'dom_accounting', domainName: 'المحاسبة', specialtyId: 'acc_fin', specialtyName: 'المحاسبة المالية', topic: 'مراجع', pathLabel: 'المحاسبة ← المحاسبة المالية', keywords: ['المحاسبة المالية'], isNarrowStudy: false };

    const articleDoc = {
      id: `doc-${jobId}`,
      rawFileId: rawId,
      sha256,
      title: cleanTitle,
      author: author || sourceName,
      publisher: sourceName,
      year: year || String(new Date().getFullYear()),
      version: '1.0',
      lang: /[\u0600-\u06FF]/.test(`${cleanTitle} ${extractedBody.slice(0, 400)}`) ? 'ar' : 'en',
      pillar: 'accounting',
      domainId: hier.domainId,
      accountingDomainId: hier.specialtyId,
      category: hier.specialtyName,
      hierarchyPath: hier.pathLabel,
      isNarrowEmpirical: Boolean(hier.isNarrowStudy),
      keywords: [...(hier.keywords || []), ext.toUpperCase()],
      source: `${sourceName} (${ext.toUpperCase()})`,
      url: sourceUrl,
      fullTextUrl: sourceUrl,
      importedAt: new Date().toISOString().slice(0, 10),
      pageCount,
      accessStatus: 'أصلي محفوظ أوفلاين ✓',
      processingStatus: extractedBody.length >= 60 ? 'Indexed' : 'Binary Saved (OCR Ready)',
      integrityScore: integrityEval.score,
      subtitle: `${hier.pathLabel} • ${(buffer.byteLength / 1048576).toFixed(2)} MB • SHA-256 موثّق`,
      body: extractedBody.length >= 60
        ? extractedBody
        : `## ملف أصلي محفوظ أوفلاين (${ext.toUpperCase()} • ${(buffer.byteLength / 1048576).toFixed(2)} MB)\n- **المجال المحاسبي:** ${hier.pathLabel}\n- **بصمة SHA-256:** \`${sha256}\`\n- **المصدر:** ${sourceName}${sourceUrl ? `\n- **الرابط الأصلي:** ${sourceUrl}` : ''}\n\n> [!rule] النسخة الأصلية محفوظة بالكامل\n> لم يُستبدل الملف بملخص؛ يمكنك عرض صفحات PDF أو تنزيل النسخة الأصلية الثنائية من شريط القارئ العلوي.`
    };
    await put(STORES.SAVED, articleDoc);

    const doneJob = upsertJob({
      id: jobId, status: STATUS.INDEXED,
      integrity: `سليم ${integrityEval.score}% (${sig.toUpperCase()} • SHA-256)`,
      textStatus: extractedBody.length >= 60 ? `مفهرس (${pageCount || 1} جزء)` : 'محفوظ ثنائياً',
      ocrStatus: ocrNote, sha256, rawFileId: rawId, docId: articleDoc.id, error: ''
    });
    onUpdate(doneJob);
    return { ok: true, duplicate: false, rawFileId: rawId, doc: articleDoc, sha256, sizeBytes: buffer.byteLength, job: doneJob };
  }

  async function downloadAndArchiveDocument({ url, title, sourceName = 'مصدر خارجي', expectedKind = 'auto', onUpdate = () => {} }) {
    const pol = getDownloadPolicy();
    if (pol.wifiOnly && isCellularConnection()) {
      const deferredId = 'dl-' + Date.now() + '-' + Math.floor(Math.random() * 999);
      const defJob = upsertJob({
        id: deferredId, title: String(title || 'مستند محاسبي').slice(0, 90), url, sourceName,
        fileType: expectedKind.toUpperCase(), sizeBytes: 0, progress: 0,
        status: STATUS.PENDING, integrity: 'مؤجّل (Wi-Fi فقط)', textStatus: 'بانتظار Wi-Fi', ocrStatus: '—',
        error: 'تم تأجيل التنزيل لأنك على بيانات الجوال ومفعّل خيار «التنزيل عبر Wi-Fi فقط».'
      });
      onUpdate(defJob);
      return { ok: false, deferred: true, error: defJob.error, job: defJob };
    }
    const preJobId = 'dl-' + Date.now() + '-' + Math.floor(Math.random() * 999);
    const preJob = upsertJob({
      id: preJobId, title: String(title || 'مستند محاسبي').slice(0, 90), url, sourceName,
      fileType: expectedKind.toUpperCase(), sizeBytes: 0, progress: 5,
      status: STATUS.DOWNLOADING, integrity: 'جاري التنزيل...', textStatus: 'انتظار', ocrStatus: '—', error: ''
    });
    onUpdate(preJob);

    try {
      const bin = await fetchBinaryVerified(url, {
        expectedKind,
        onProgress: (pct, recv) => {
          if (window.GoldCore.setOpsStatus) window.GoldCore.setOpsStatus(`جاري التنزيل الأصلي: ${String(title || '').slice(0, 32)} (${pct}%)`, true);
          const upd = upsertJob({ id: preJobId, progress: pct, sizeBytes: recv, status: STATUS.DOWNLOADING });
          onUpdate(upd);
        }
      });
      // إزالة المهمة المؤقتة قبل الحفظ النهائي الموحد لتفادي الازدواج في السجل
      const cleanJobs = loadJobs().filter((j) => j.id !== preJobId);
      saveJobs(cleanJobs);
      if (window.GoldCore.setOpsStatus) window.GoldCore.setOpsStatus('', false);
      return await archiveVerifiedBinary({
        buffer: bin.buffer,
        filename: `${String(title || url.split('/').pop() || 'document').replace(/\.[^.]+$/, '')}.${bin.ext}`,
        mime: bin.contentType,
        sourceUrl: bin.finalUrl,
        sourceName,
        expectedKind,
        onUpdate
      });
    } catch (err) {
      if (window.GoldCore.setOpsStatus) window.GoldCore.setOpsStatus('', false);
      const failJob = upsertJob({
        id: preJobId, status: STATUS.FAILED, integrity: 'فشل التحقق',
        error: err && err.message ? err.message : 'خطأ غير معروف'
      });
      onUpdate(failJob);
      return { ok: false, error: failJob.error, job: failJob };
    }
  }

  function renderDownloadManagerHtml(jobs = loadJobs()) {
    if (!jobs.length) {
      return '<p class="muted-sm">لا توجد عمليات تنزيل مسجّلة بعد — أي ملف تحمّله من البحث أو Gmail أو QR أو رابط مباشر سيظهر هنا مع فحص التوقيع وبصمة SHA-256.</p>';
    }
    const statusCls = (s) => (s === STATUS.INDEXED || s === STATUS.DOWNLOADED ? 'ar-ok' : (s === STATUS.FAILED ? 'ar-no' : 'ar-warn'));
    return jobs.slice(0, 20).map((j) => `
      <div class="mt-card" style="padding:10px 11px;">
        <div class="row-between" style="margin-bottom:4px;">
          <strong style="font-size:0.83rem; flex:1; min-width:0;">${escapeHtml(j.title)}</strong>
          <span class="dim-chip ${statusCls(j.status)}">${escapeHtml(j.status)}</span>
        </div>
        <div class="muted-sm" style="margin-bottom:4px;">
          ${escapeHtml(j.sourceName)} • ${escapeHtml(j.fileType || 'FILE')} • ${j.sizeBytes ? `${(j.sizeBytes / 1048576).toFixed(2)} MB` : '—'} • ${escapeHtml(j.integrity || '')}
        </div>
        <div class="muted-sm" style="margin-bottom:4px;">
          النص: ${escapeHtml(j.textStatus || '—')} • OCR: ${escapeHtml(j.ocrStatus || '—')} • ${j.createdAt ? new Date(j.createdAt).toLocaleDateString('ar') : ''}
        </div>
        ${j.status === STATUS.DOWNLOADING ? `<div class="prog-track" style="margin-bottom:5px;"><div class="prog-fill" style="width:${j.progress || 0}%;"></div></div>` : ''}
        ${j.error ? `<div class="err-text" style="font-size:0.74rem; margin-bottom:4px;">السبب: ${escapeHtml(j.error)}</div>` : ''}
        <div class="row-between">
          <span class="muted-sm">${j.sha256 ? `SHA: ${j.sha256.slice(0, 12)}…` : ''}</span>
          ${j.status === STATUS.FAILED && j.url ? `<button type="button" class="btn-secondary btn-xs dl-retry-btn" data-dl-id="${escapeHtml(j.id)}">إعادة المحاولة ↻</button>` : ''}
        </div>
      </div>`).join('');
  }

  return {
    STATUS,
    CONNECTOR_REGISTRY,
    registerConnector,
    getDownloadPolicy,
    saveDownloadPolicy,
    isCellularConnection,
    getPendingOrFailedJobs,
    resumePendingQueue,
    validateZipArchiveSafety,
    discoverDocumentLinksFromPage,
    downloadWithFallbackSources,
    OFFICIAL_AUTHORITY_HOSTS,
    SUPPORTED_FORMATS,
    classifyAccessKind,
    scoreFileIntegrity,
    fetchWithRangeResume,
    detectFileSignature,
    computeSha256,
    isSafeExternalUrl,
    loadJobs,
    fetchBinaryVerified,
    archiveVerifiedBinary,
    downloadAndArchiveDocument,
    renderDownloadManagerHtml
  };
})();
