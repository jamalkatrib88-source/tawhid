/* النواة التحريرية V4: IndexedDB v4 (بلا سقف localStorage) + هجرة صفرية + AES-GCM + Auto-Fit PNG + هوامش منبثقة + كاشف مصطلحات أوفلاين + Diff */
window.GoldCore = (() => {
  'use strict';

  const DB_NAME = 'MizanGoldenV11DB';
  const DB_VER = 12;
  const STORES = {
    SAVED: 'savedArticles',
    AI_CACHE: 'aiCache',
    CHATS: 'articleChats',
    NOTES: 'userNotes',
    HISTORY: 'readHistory',
    GLOSSARY: 'personalGlossary',
    HIGHLIGHTS: 'highlightsStore',
    MARGINS: 'marginsStore',
    READLATER: 'readLaterStore',
    SEARCH_CACHE: 'searchCacheStore',
    AUDIO_BLOBS: 'audioBlobsStore',
    EXCERPTS: 'excerptsStore',
    RAW_FILES: 'rawFilesStore',
    SUMMARIES: 'summariesStore',
    TRANSLATIONS: 'translationsStore',
    EMBEDDINGS: 'embeddingsStore',
    RESEARCH_PAPERS: 'researchPapersStore',
    CUSTOM_SOURCES: 'customSourcesStore',
    BOOKMARKS: 'bookmarksStore'
  };
  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) { reject(new Error('IndexedDB غير مدعوم')); return; }
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        const keyMap = {
          [STORES.SAVED]: 'id', [STORES.AI_CACHE]: 'key', [STORES.CHATS]: 'articleId',
          [STORES.NOTES]: 'id', [STORES.HISTORY]: 'id', [STORES.GLOSSARY]: 'id',
          [STORES.HIGHLIGHTS]: 'id', [STORES.MARGINS]: 'key', [STORES.READLATER]: 'id',
          [STORES.SEARCH_CACHE]: 'key', [STORES.AUDIO_BLOBS]: 'key', [STORES.EXCERPTS]: 'id',
          [STORES.RAW_FILES]: 'id', [STORES.SUMMARIES]: 'key', [STORES.TRANSLATIONS]: 'key',
          [STORES.EMBEDDINGS]: 'id', [STORES.RESEARCH_PAPERS]: 'id',
          [STORES.CUSTOM_SOURCES]: 'id', [STORES.BOOKMARKS]: 'id'
        };
        for (const [sName, kp] of Object.entries(keyMap)) {
          if (!db.objectStoreNames.contains(sName)) db.createObjectStore(sName, { keyPath: kp });
        }
      };
      const timer = setTimeout(() => reject(new Error('IndexedDB timeout')), 4500);
      req.onblocked = () => { clearTimeout(timer); reject(new Error('IndexedDB blocked')); };
      req.onsuccess = () => { clearTimeout(timer); resolve(req.result); };
      req.onerror = () => { clearTimeout(timer); reject(req.error); };
    });
    return dbPromise;
  }

  const STORE_KEYS = {
    savedArticles: 'id', aiCache: 'key', articleChats: 'articleId', userNotes: 'id',
    readHistory: 'id', personalGlossary: 'id', highlightsStore: 'id', marginsStore: 'key',
    readLaterStore: 'id', searchCacheStore: 'key', audioBlobsStore: 'key', excerptsStore: 'id',
    rawFilesStore: 'id', summariesStore: 'key', translationsStore: 'key', embeddingsStore: 'id',
    researchPapersStore: 'id', customSourcesStore: 'id', bookmarksStore: 'id'
  };

  function sanitizeUrl(rawUrl) {
    const u = String(rawUrl || '').trim();
    if (!u) return '';
    try {
      const parsed = new URL(u);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href;
    } catch {}
    return '';
  }

  async function put(store, obj, _retried = false) {
    if (!obj || typeof obj !== 'object') throw new Error('سجل غير صالح للحفظ.');
    const kp = STORE_KEYS[store];
    if (kp && (!obj[kp] || typeof obj[kp] !== 'string')) {
      throw new Error(`المفتاح الإلزامي (${kp}) مفقود في مخزن ${store}.`);
    }
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).put({ ...obj, updatedAt: obj.updatedAt || Date.now() });
        tx.oncomplete = () => resolve(true);
        tx.onabort = () => reject(tx.error || new Error('أُجهضت معاملة التخزين (قد تكون المساحة ممتلئة).'));
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      // إعادة فتح قاعدة البيانات تلقائياً عند إغلاقها المفاجئ من النظام
      if (!_retried && err && /closing|InvalidStateError|closed/i.test(String(err.name || '') + ' ' + String(err.message || ''))) {
        dbPromise = null;
        return put(store, obj, true);
      }
      throw err;
    }
  }

  async function get(store, key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function getAll(store) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).getAll();
      req.onsuccess = () => resolve((req.result || []).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)));
      req.onerror = () => reject(req.error);
    });
  }

  async function del(store, key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function clearStore(store) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  // هجرة صفرية شاملة من v1 و v2 و v3 (IndexedDB + نقل المظللات والهوامش من localStorage إلى IndexedDB)
  async function migrateFromOlderVersions() {
    if (localStorage.getItem('mizan_golden_v11_migrated')) return { migrated: 0 };
    let migrated = 0;

    // 1. نقل الجداول من قواعد البيانات السابقة
    for (const dbName of ['MizanGoldenV8DB', 'MizanGoldenV4DB', 'MizanGoldenV3DB', 'MizanGoldenV2DB', 'MizanGoldenLibraryDB_v1']) {
      try {
        const oldDb = await new Promise((resolve) => {
          let done = false;
          const finish = (v) => { if (!done) { done = true; resolve(v); } };
          setTimeout(() => finish(null), 1500);
          try {
            const r = indexedDB.open(dbName);
            r.onupgradeneeded = () => {};
            r.onblocked = () => finish(null);
            r.onsuccess = () => finish(r.result);
            r.onerror = () => finish(null);
          } catch { finish(null); }
        });
        if (!oldDb) continue;
        const map = [
          ['savedArticles', STORES.SAVED], ['aiCache', STORES.AI_CACHE], ['aiTranslations', STORES.AI_CACHE],
          ['articleChats', STORES.CHATS], ['userNotes', STORES.NOTES], ['readHistory', STORES.HISTORY],
          ['personalGlossary', STORES.GLOSSARY]
        ];
        for (const [osName, nsName] of map) {
          if (oldDb.objectStoreNames.contains(osName)) {
            const rows = await new Promise((res) => {
              const tx = oldDb.transaction(osName, 'readonly');
              const req = tx.objectStore(osName).getAll();
              req.onsuccess = () => res(req.result || []);
              req.onerror = () => res([]);
            });
            for (const row of rows) { await put(nsName, row).catch(() => {}); migrated++; }
          }
        }
        oldDb.close();
      } catch {}
    }

    // 2. نقل المظللات والملاحظات الهامشية وطابور القراءة من localStorage إلى IndexedDB v4 (حل V3-13)
    for (const k of ['mizan_golden_v3_prefs', 'mizan_golden_v2_prefs', 'mizan_golden_prefs_v1']) {
      try {
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const p = JSON.parse(raw);
        if (Array.isArray(p.highlights)) {
          for (const h of p.highlights) { if (h && h.id) { await put(STORES.HIGHLIGHTS, h); migrated++; } }
        }
        if (p.marginNotes && typeof p.marginNotes === 'object') {
          for (const [mk, mv] of Object.entries(p.marginNotes)) {
            if (mv) { await put(STORES.MARGINS, { key: mk, text: mv }); migrated++; }
          }
        }
        if (Array.isArray(p.readLater)) {
          for (const rl of p.readLater) { if (rl && rl.id) { await put(STORES.READLATER, rl); migrated++; } }
        }
        break;
      } catch {}
    }

    localStorage.setItem('mizan_golden_v11_migrated', String(Date.now()));
    return { migrated };
  }

  // تشفير WebCrypto AES-GCM 256 للنسخ الاحتياطية ولمفاتيح API مع قفل PIN (حل V3-07)
  const CryptoBox = {
    isSupported() { return Boolean(window.crypto && window.crypto.subtle); },
    async deriveKey(password, salt) {
      const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    },
    async encryptText(plainText, password) {
      if (!this.isSupported()) throw new Error('التشفير AES-GCM يتطلب بيئة آمنة.');
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await this.deriveKey(password, salt);
      const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plainText));
      const b64 = (arr) => btoa(String.fromCharCode(...new Uint8Array(arr)));
      return JSON.stringify({ encrypted: true, alg: 'AES-GCM-256', salt: b64(salt), iv: b64(iv), data: b64(cipher) });
    },
    async decryptText(envelope, password) {
      if (!this.isSupported()) throw new Error('فك التشفير غير مدعوم.');
      const obj = typeof envelope === 'string' ? JSON.parse(envelope) : envelope;
      const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
      const key = await this.deriveKey(password, fromB64(obj.salt));
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(obj.iv) }, key, fromB64(obj.data));
      return new TextDecoder().decode(plain);
    }
  };

  // تطبيع الأرقام العربية-الهندية (٠-٩) والفواصل إلى أرقام قياسية (حل V3-08)
  function normalizeDigits(str) {
    return String(str || '')
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
      .replace(/٫/g, '.')
      .replace(/٬/g, ',');
  }

  function normalizeArabic(text) {
    return normalizeDigits(text)
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .trim();
  }


  // قصّ ذكي عند حدود الكلمات الكاملة بدون بتر وسط الكلمة أو ترك قوس مفتوح (البند 24)

  // معقّم صارم لمخرجات Markdown والذكاء الاصطناعي لمنع أي حقن XSS (البند 58)
  function sanitizeRenderedHtml(rawHtml) {
    let s = String(rawHtml || '');
    s = s.replace(/<(script|iframe|object|embed|style|form|meta|link)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
    s = s.replace(/<(script|iframe|object|embed|meta|link)\b[^>]*\/?>/gi, '');
    s = s.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    s = s.replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html)[^"']*\2/gi, '$1=$2#$2');
    return s;
  }

  // فحص البنية المهيكلة لردود الذكاء الاصطناعي قبل عرضها (البند 54)
  function validateAiJsonSchema(obj, requiredFields = []) {
    if (!obj || typeof obj !== 'object') return { ok: false, missing: requiredFields };
    const missing = requiredFields.filter((k) => !(k in obj) || obj[k] === null || obj[k] === undefined);
    return { ok: missing.length === 0, missing };
  }

  function smartClip(raw, maxLen = 120) {
    const s = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!s || s.length <= maxLen) return s;
    let cut = s.slice(0, maxLen);
    const lastSp = cut.lastIndexOf(' ');
    if (lastSp > Math.floor(maxLen * 0.55)) cut = cut.slice(0, lastSp);
    cut = cut.replace(/[\s،,.:؛\-—(«\[]+$/, '');
    // إغلاق أو إزالة أي قوس مفتوح غير مغلق
    const openP = (cut.match(/\(/g) || []).length;
    const closeP = (cut.match(/\)/g) || []).length;
    if (openP > closeP) {
      const idx = cut.lastIndexOf('(');
      if (idx > Math.floor(maxLen * 0.4)) cut = cut.slice(0, idx).replace(/[\s،,.:؛\-—]+$/, '');
    }
    return cut + '…';
  }

  // تنسيق إنساني طبيعي للوقت بالعربية بدلاً من "0.0 س" (البند 25)
  function formatArabicDuration(totalSeconds) {
    const mins = Math.max(0, Math.round((Number(totalSeconds) || 0) / 60));
    if (mins === 0) return '0 دقيقة';
    if (mins === 1) return 'دقيقة واحدة';
    if (mins === 2) return 'دقيقتان';
    if (mins <= 10) return `${mins} دقائق`;
    if (mins < 60) return `${mins} دقيقة`;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    const hLbl = hrs === 1 ? 'ساعة' : (hrs === 2 ? 'ساعتان' : (hrs <= 10 ? `${hrs} ساعات` : `${hrs} ساعة`));
    if (rem === 0) return hLbl;
    const mLbl = rem === 1 ? 'دقيقة' : (rem === 2 ? 'دقيقتان' : (rem <= 10 ? `${rem} دقائق` : `${rem} دقيقة`));
    return `${hLbl} و${mLbl}`;
  }

  // عزل المصطلحات الأجنبية والأقواس اللاتينية بوسم <bdi dir="ltr"> لمنع انقلاب الترقيم (البند 22)
  function wrapBiDiHtml(escapedStr) {
    return String(escapedStr || '').replace(/(^|[\s(«])([A-Za-z][A-Za-z0-9\-/.\s]{1,32}[A-Za-z0-9])(?=[\s)».,،؛:]|$)/g, (m, pre, term) => {
      return `${pre}<bdi dir="ltr">${term}</bdi>`;
    });
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function cleanImportedText(raw) {
    return String(raw || '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/\r/g, '')
      .replace(/\[\d+(?:[,\s–-]+\d+)*\]/g, '')
      .replace(/\[(?:citation needed|بحاجة لمصدر|تعديل|edit)\]/gi, '')
      .replace(/^(?:Forwarded from|محول من|توجيه من).*$/gm, '')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function findDuplicate(article, list) {
    const nt = normalizeArabic(article.title);
    return (list || []).find((a) => a.id === article.id || (nt.length > 6 && normalizeArabic(a.title) === nt)) || null;
  }

  function countWords(text) { return String(text || '').trim().split(/\s+/).filter(Boolean).length; }
  function estimateReadMinutes(text) { return Math.max(1, Math.round(countWords(text) / 165)); }
  function estimateReadTimeLabel(text) {
    const m = estimateReadMinutes(text);
    return `${m} ${m === 1 ? 'دقيقة' : m <= 10 ? 'دقائق' : 'دقيقة'}`;
  }

  function buildAcademicCitations(article) {
    const author = String(article.authors || article.author || '').trim();
    const year = article.year ? String(article.year).trim() : '';
    const title = String(article.title || '').trim() || 'عنوان غير محدد';
    const journal = String(article.journal || article.source || '').trim();
    const doi = String(article.doi || '').trim();
    const url = String(article.url || '').trim();

    const apaAuthor = author ? `${author}. ` : '';
    const apaYear = year ? `(${year}). ` : '(n.d.). ';
    const apaJournal = journal ? ` ${journal}.` : '';
    const apaRef = doi ? ` https://doi.org/${doi}` : (url ? ` ${url}` : '');
    const apa = `${apaAuthor}${apaYear}${title}.${apaJournal}${apaRef}`.replace(/\s+/g, ' ').trim();

    const harvAuthor = author ? `${author} ` : '';
    const harvYear = year ? `(${year}) ` : '(n.d.) ';
    const harvJournal = journal ? `, ${journal}` : '';
    const harvRef = doi ? `. DOI: ${doi}` : (url ? `. Available at: ${url}` : '');
    const harvard = `${harvAuthor}${harvYear}'${title}'${harvJournal}${harvRef}.`.replace(/\.\./g, '.').replace(/\s+/g, ' ').trim();

    return { apa, harvard };
  }

  function applyBionicAnchors(htmlStr) {
    return htmlStr.replace(/(^|>)([^<]+)(<|$)/g, (full, pre, txt, post) => {
      const tr = txt.replace(/([\u0600-\u06FFA-Za-z]{4,})/g, (w) => {
        const s = Math.max(2, Math.ceil(w.length * 0.42));
        return `<b class="bionic-anchor">${w.slice(0, s)}</b>${w.slice(s)}`;
      });
      return pre + tr + post;
    });
  }

  // كاشف المصطلحات الأوفلاين (بصفر توكن! — حل V3-20)
  let glossaryRegexCache = null;
  function getOfflineGlossaryMatchers() {
    if (glossaryRegexCache) return glossaryRegexCache;
    const list = window.GOLD_OFFLINE_GLOSSARY || [];
    const map = new Map();
    const terms = [];
    list.forEach((item) => {
      if (item.ar && item.ar.length >= 4) { map.set(item.ar, item); terms.push(item.ar); }
      if (item.en && item.en.length >= 3 && /^[A-Za-z0-9/\s-]+$/.test(item.en)) {
        const shortEn = item.en.split('(')[0].trim();
        if (shortEn.length >= 3) { map.set(shortEn.toLowerCase(), item); terms.push(shortEn); }
      }
    });
    terms.sort((a, b) => b.length - a.length);
    const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = terms.length ? new RegExp(`(${terms.slice(0, 110).map(escRe).join('|')})`, 'gi') : null;
    glossaryRegexCache = { re, map };
    return glossaryRegexCache;
  }

  function applyOfflineGlossaryLinks(htmlStr) {
    const { re, map } = getOfflineGlossaryMatchers();
    if (!re) return htmlStr;
    const marked = new Set();
    return htmlStr.replace(/(^|>)([^<]+)(<|$)/g, (full, pre, txt, post) => {
      const out = txt.replace(re, (match) => {
        const key = map.has(match) ? match : match.toLowerCase();
        const entry = map.get(key);
        if (!entry || marked.has(entry.ar)) return match;
        marked.add(entry.ar);
        return `<span class="gloss-term" data-gloss="${escapeHtml(entry.ar)}">${match}</span>`;
      });
      return pre + out + post;
    });
  }

  function formatMathExpr(expr) {
    let s = escapeHtml(expr)
      .replace(/\\times/g, ' × ').replace(/\\div/g, ' ÷ ').replace(/\\pm/g, ' ± ')
      .replace(/\\approx/g, ' ≈ ').replace(/\\leq/g, ' ≤ ').replace(/\\geq/g, ' ≥ ')
      .replace(/\\neq/g, ' ≠ ').replace(/\\sum/g, ' ∑ ').replace(/\\sqrt\{([^}]+)\}/g, '√($1)');
    s = s.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '<span class="m-frac"><span class="m-num">$1</span><span class="m-den">$2</span></span>');
    s = s.replace(/_\{([^}]+)\}/g, '<sub>$1</sub>').replace(/_([A-Za-z0-9])/g, '<sub>$1</sub>');
    s = s.replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>').replace(/\^([A-Za-z0-9])/g, '<sup>$1</sup>');
    return s;
  }

  function tableDataToCsv(headers, rows) {
    return '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(',')).join('\n');
  }

  function renderEditorialMarkdown(md, options = {}) {
    const { bionic = false, mobileCards = true, numberParas = false, autoGlossary = false, highlightKpis = false } = options;
    const footnotes = [];
    const lines = cleanImportedText(md).split('\n');
    let html = '', inList = false, i = 0, pCounter = 0;

    function inlineFmt(str) {
      let s = String(str || '').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) => {
        footnotes.push({ label, url });
        return `${label}[[FN:${footnotes.length}]]`;
      }).replace(/(https?:\/\/[^\s)]+)/g, (url) => {
        footnotes.push({ label: url.replace(/^https?:\/\//, '').slice(0, 42), url });
        return `[[FN:${footnotes.length}]]`;
      });

      s = escapeHtml(s)
        .replace(/\[\[FN:(\d+)\]\]/g, (_, idxStr) => {
          const fn = footnotes[Number(idxStr) - 1] || { label: '', url: '' };
          return `<button type="button" class="fn-ref-btn" data-fn-num="${idxStr}" data-fn-label="${escapeHtml(fn.label)}" data-fn-url="${escapeHtml(sanitizeUrl(fn.url))}">[${idxStr}]</button>`;
        })
        .replace(/\[فقرة\s*(\d+)\]/g, '<span class="para-cite-chip" data-jump-para="$1">فقرة $1</span>')
        .replace(/\$\$([^$]+)\$\$/g, (_, eq) => `<span class="math-inline">${formatMathExpr(eq)}</span>`)
        .replace(/\$([^$\n]+)\$/g, (_, eq) => `<span class="math-inline">${formatMathExpr(eq)}</span>`)
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/`([^`]+)`/g, '<code>$1</code>');

      if (autoGlossary) s = applyOfflineGlossaryLinks(s);
      if (highlightKpis) s = applyKpiHighlights(s);
      return bionic ? applyBionicAnchors(s) : s;
    }

    while (i < lines.length) {
      const line = lines[i].trim();

      if (line.startsWith('$$') && line.endsWith('$$') && line.length > 4) {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<div class="math-block" dir="ltr">${formatMathExpr(line.slice(2, -2).trim())}</div>`;
        i++; continue;
      }

      const calloutMatch = line.match(/^>\s*\[!(rule|example|warning|counter)\]\s*(.*)$/i);
      if (calloutMatch) {
        if (inList) { html += '</ul>'; inList = false; }
        const kind = calloutMatch[1].toLowerCase();
        const titleTxt = calloutMatch[2].trim() || { rule: 'قاعدة ذهبية', example: 'مثال رقمي تطبيقي', warning: 'تنبيه وخطأ شائع', counter: 'الحجة المضادة' }[kind];
        const bodyLines = [];
        i++;
        while (i < lines.length && lines[i].trim().startsWith('>')) { bodyLines.push(lines[i].trim().replace(/^>\s?/, '')); i++; }
        const inner = bodyLines.map((bl) => (bl.startsWith('$$') && bl.endsWith('$$')) ? `<div class="math-block" dir="ltr">${formatMathExpr(bl.slice(2, -2))}</div>` : `<p>${inlineFmt(bl)}</p>`).join('');
        html += `<div class="sem-callout callout-${kind}"><div class="callout-title">${escapeHtml(titleTxt)}</div>${inner}</div>`;
        continue;
      }

      if (line.startsWith('|') && line.endsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())) {
        if (inList) { html += '</ul>'; inList = false; }
        const headers = line.slice(1, -1).split('|').map((c) => c.trim());
        i += 2;
        const rowsData = [];
        while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
          rowsData.push(lines[i].trim().slice(1, -1).split('|').map((c) => c.trim()));
          i++;
        }
        const csvEncoded = encodeURIComponent(tableDataToCsv(headers, rowsData));
        const csvBtn = `<div class="table-actions-bar"><button type="button" class="btn-link csv-table-dl-btn" data-csv="${csvEncoded}">تصدير الجدول إلى Excel (CSV) ↓</button></div>`;
        if (mobileCards && headers.length >= 4) {
          html += `<div class="mobile-table-cards">${csvBtn}${rowsData.map((r) => `<div class="mt-card"><div class="mt-card-head">${inlineFmt(r[0] || '')}</div>${r.slice(1).map((val, ci) => `<div class="mt-card-row"><span class="mt-lbl">${escapeHtml(headers[ci + 1] || '')}:</span><span class="mt-val">${inlineFmt(val)}</span></div>`).join('')}</div>`).join('')}</div>`;
        } else {
          html += `<div class="ed-table-wrap">${csvBtn}<table class="ed-table"><thead><tr>${headers.map((h) => `<th>${inlineFmt(h)}</th>`).join('')}</tr></thead><tbody>${rowsData.map((r) => `<tr>${r.map((c) => `<td>${inlineFmt(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
        }
        continue;
      }

      if (/^#{1,3}\s+/.test(line)) {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<h3 class="ed-h">${inlineFmt(line.replace(/^#{1,3}\s+/, ''))}</h3>`;
      } else if (line.startsWith('> ')) {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<blockquote class="ed-quote">${inlineFmt(line.slice(2))}</blockquote>`;
      } else if (/^[-*•]\s+/.test(line)) {
        if (!inList) { html += '<ul class="ed-list">'; inList = true; }
        html += `<li class="ed-li">${inlineFmt(line.replace(/^[-*•]\s+/, ''))}</li>`;
      } else if (/^\d+\.\s+/.test(line)) {
        if (!inList) { html += '<ul class="ed-list">'; inList = true; }
        html += `<li class="ed-li">${inlineFmt(line)}</li>`;
      } else if (line === '---') {
        if (inList) { html += '</ul>'; inList = false; }
        html += '<div class="ed-ornament"><span>✦</span></div>';
      } else if (line === '') {
        if (inList) { html += '</ul>'; inList = false; }
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        pCounter++;
        const pBadge = numberParas ? `<span class="p-num-tag">${pCounter}</span>` : '';
        html += `<p class="ed-p" data-pnum="${pCounter}">${pBadge}${inlineFmt(line)}</p>`;
      }
      i++;
    }
    if (inList) html += '</ul>';

    if (footnotes.length) {
      html += `<div class="clean-footnotes"><h4>الهوامش والروابط المرجعية</h4><ol>${footnotes.map((fn) => `<li><a href="${escapeHtml(sanitizeUrl(fn.url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(fn.label)} ↗</a></li>`).join('')}</ol></div>`;
    }
    return sanitizeRenderedHtml(html);
  }

  function renderInterleavedBilingual(arBody, enBody, options = {}) {
    const arParas = cleanImportedText(arBody).split(/\n\n+/).filter(Boolean);
    const enParas = cleanImportedText(enBody).split(/\n\n+/).filter(Boolean);
    const maxLen = Math.max(arParas.length, enParas.length);
    let html = '<div class="bilingual-stack">';
    for (let i = 0; i < maxLen; i++) {
      const ar = arParas[i] ? renderEditorialMarkdown(arParas[i], options) : '';
      const en = enParas[i] ? `<details class="bilingual-en-toggle" open><summary>الأصل الإنجليزي</summary><div class="bilingual-en" dir="ltr">${escapeHtml(enParas[i])}</div></details>` : '';
      html += `<div class="bilingual-pair">${ar}${en}</div>`;
    }
    html += '</div>';
    return html;
  }

  // عارض مقارنة الفروق (Diff View — حل V3-18)
  // تصدير بطاقة اقتباس PNG بتناسب حجم خط وارتفاع تلقائي (Auto-Fit Typography — حل V3-16)
  // مصدّر بطاقات Anki (TSV/CSV) من التظليلات والمعجم الشخصي
  function buildAnkiCsvExport(highlights, glossary) {
    const rows = [['الوجه الأمامي (السؤال / المصطلح)', 'الوجه الخلفي (الشرح / القاعدة)', 'الوسم']];
    (glossary || []).forEach((g) => rows.push([g.term, g.meaning, 'معجمي_ميزان']));
    (highlights || []).forEach((h) => rows.push([`قاعدة من: ${h.articleTitle}`, h.text, h.color || 'ذهبي']));
    return '\uFEFF' + rows.map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(',')).join('\n');
  }

  // مصدّر مجلد بحثي كامل ككتيّب HTML/PDF جاهز للطباعة
  // قفل PIN يحفظ رمز الجلسة مؤقتاً في الذاكرة فقط لفك تشفير مفاتيح API المشفرة بـ AES-GCM
  let sessionPinSecret = '';
  const PinLock = {
    KEY: 'mizan_golden_pin_v4',
    LEGACY: ['mizan_golden_pin_v3', 'mizan_golden_pin_v2'],
    async hash(pin, saltTag = 'gold-v4-pin::') {
      const s = `${saltTag}${pin}`;
      if (window.crypto && window.crypto.subtle) {
        try {
          const d = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
          return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, '0')).join('');
        } catch {}
      }
      let h = 2166136261;
      for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
      return `fnv-${(h >>> 0).toString(16)}`;
    },
    isEnabled() { return Boolean(localStorage.getItem(this.KEY) || this.LEGACY.some((k) => localStorage.getItem(k))); },
    getSessionSecret() { return sessionPinSecret; },
    async setPin(pin) {
      if (!/^\d{4,6}$/.test(String(pin))) throw new Error('أدخل رمزاً رقمياً من 4 إلى 6 أرقام.');
      localStorage.setItem(this.KEY, await this.hash(pin));
      this.LEGACY.forEach((k) => localStorage.removeItem(k));
      sessionPinSecret = String(pin);
    },
    async verify(pin) {
      const saved = localStorage.getItem(this.KEY);
      if (saved) {
        const ok = (await this.hash(pin)) === saved;
        if (ok) sessionPinSecret = String(pin);
        return ok;
      }
      for (const [k, st] of [['mizan_golden_pin_v3', 'gold-v3-pin::'], ['mizan_golden_pin_v2', 'gold-v2-pin::']]) {
        const leg = localStorage.getItem(k);
        if (leg && (await this.hash(pin, st)) === leg) { await this.setPin(pin); return true; }
      }
      return false;
    },
    disable() {
      localStorage.removeItem(this.KEY);
      this.LEGACY.forEach((k) => localStorage.removeItem(k));
      sessionPinSecret = '';
    }
  };

  function downloadFile(content, filename, mime = 'application/json;charset=utf-8') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }


  // إبراز الأرقام والنسب المالية والمعايير تلقائياً داخل المتن (Auto-Highlight KPIs)
  function applyKpiHighlights(htmlStr) {
    return htmlStr.replace(/(^|>)([^<]+)(<|$)/g, (full, pre, txt, post) => {
      const out = txt.replace(/(\b(?:IFRS|IAS|ISA)\s*\d+\b|\$?\d[\d,]*(?:\.\d+)?(?:\s*%|\$|x|×)?)/g, (m) => {
        if (/^\d{1,2}$/.test(m)) return m; // تجنب تلوين الأرقام العادية الصغيرة
        return `<span class="kpi-num" dir="ltr">${m}</span>`;
      });
      return pre + out + post;
    });
  }

  // غلاف تحريري هندسي مولّد SVG لكل ركن (لعرض المجلة الفاخر بدون صور خارجية)
  // تصدير كامل مجموعة بطاقات التلخيص ككتيّب شرائح PDF عمودي فاخر للجوال!

  // فصل صارم بين «ورقة 1: المقال الصافي» و«ورقة 2: الأمثلة والحالات المدمجة» بدون خلط أو تقطيع!

  // تنزيل المقال كملف HTML مستقل تماماً يعمل أوفلاين في أي متصفح أو كملف Markdown (.md)
  function downloadStandaloneArticleFile(article, format = 'html') {
    const safeName = String(article.title || 'mizan-article').replace(/[\\/:*?"<>|]/g, '').slice(0, 50).trim() || 'article';
    if (format === 'md') {
      const md = `# ${article.title}\n\n> ${article.subtitle || ''}\n- **المصدر:** ${article.source || 'الميزان الذهبي'}\n- **الرابط:** ${article.url || 'أوفلاين'}\n\n---\n\n${article.body || ''}`;
      downloadFile(md, `${safeName}.md`, 'text/markdown;charset=utf-8');
      return;
    }
    const htmlDoc = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${escapeHtml(article.title)}</title>
      <style>body{font-family:Tahoma,Arial,sans-serif;background:#F6F1E7;color:#1B1813;line-height:1.95;max-width:720px;margin:0 auto;padding:22px 16px}
      h1{font-size:1.55rem;line-height:1.4;color:#0F1B2B;margin-bottom:8px}h3{color:#8C6018;margin-top:22px}
      .meta{font-size:0.82rem;color:#655B4C;border-bottom:1px solid #E2D8C5;padding-bottom:10px;margin-bottom:16px}
      .sem-callout{border-right:4px solid #B8842E;background:#EFE8DA;padding:10px 13px;border-radius:10px;margin:12px 0}
      table{width:100%;border-collapse:collapse;margin:12px 0}th,td{border:1px solid #D5CBB8;padding:8px;text-align:right}th{background:#0F1B2B;color:#F5D993}</style></head>
      <body><h1>${escapeHtml(article.title)}</h1><div class="meta">${escapeHtml(article.category || '')} • ${escapeHtml(article.source || '')} ${article.url ? `• <a href="${escapeHtml(article.url)}">المصدر</a>` : ''}</div>${renderEditorialMarkdown(article.body || '', { mobileCards: false })}</body></html>`;
    downloadFile(htmlDoc, `${safeName}.html`, 'text/html;charset=utf-8');
  }

  async function copyTextReliable(text) {
    const clean = String(text || '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try { await navigator.clipboard.writeText(clean); return true; } catch {}
    }
    const ta = document.createElement('textarea');
    ta.value = clean; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    document.body.removeChild(ta);
    return ok;
  }


  function parseJsonSafely(text) {
    let clean = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    const objS = clean.indexOf('{'), objE = clean.lastIndexOf('}');
    const arrS = clean.indexOf('['), arrE = clean.lastIndexOf(']');
    if (arrS !== -1 && arrE > arrS && (objS === -1 || arrS < objS)) {
      clean = clean.slice(arrS, arrE + 1);
    } else if (objS !== -1 && objE > objS) {
      clean = clean.slice(objS, objE + 1);
    }
    const attempts = [
      clean,
      clean.replace(/,\s*([}\]])/g, '$1'),
      clean.replace(/,\s*([}\]])/g, '$1').replace(/[\u201C\u201D]/g, '"')
    ];
    for (const cand of attempts) { try { return JSON.parse(cand); } catch {} }
    return null;
  }


  // #10 نظام مفاتيح الميزات الآمنة (Feature Flags) لعزل الميزات المتقدمة دون الإخلال باستقرار النواة
  const FF_KEY = 'mizan_feature_flags_v1';
  const DEFAULT_FEATURE_FLAGS = {
    offlinePdfVendor: true,
    focusReadingLine: true,
    smartParaTools: true,
    cloudDeltaPreview: true,
    autoPreUpgradeCheckpoint: true
  };
  function getFeatureFlags() {
    try {
      const saved = JSON.parse(localStorage.getItem(FF_KEY) || '{}');
      return { ...DEFAULT_FEATURE_FLAGS, ...(saved && typeof saved === 'object' ? saved : {}) };
    } catch { return { ...DEFAULT_FEATURE_FLAGS }; }
  }
  function isFeatureEnabled(flagName) {
    const flags = getFeatureFlags();
    return Boolean(flags[flagName]);
  }
  function setFeatureFlag(flagName, enabled) {
    const next = { ...getFeatureFlags(), [flagName]: Boolean(enabled) };
    try { localStorage.setItem(FF_KEY, JSON.stringify(next)); } catch {}
    return next;
  }


  // #19 شريط حالة العمليات الهادئ (Quiet Global Ops Bar) دون تكديس إشعارات منبثقة
  function setOpsStatus(msg = '', active = false) {
    const bar = document.getElementById('globalOpsBar');
    const txt = document.getElementById('globalOpsText');
    if (!bar || !txt) return;
    if (!active || !msg) {
      bar.classList.add('hidden');
      txt.textContent = '';
    } else {
      txt.textContent = String(msg).slice(0, 120);
      bar.classList.remove('hidden');
    }
  }


  return {
    STORES, setOpsStatus, DEFAULT_FEATURE_FLAGS, getFeatureFlags, isFeatureEnabled, setFeatureFlag, parseJsonSafely, downloadStandaloneArticleFile, copyTextReliable, put, get, getAll, del, clearStore,
    migrateFromOlderVersions, CryptoBox,
    normalizeDigits, normalizeArabic, escapeHtml, sanitizeUrl, smartClip, formatArabicDuration, wrapBiDiHtml, sanitizeRenderedHtml, validateAiJsonSchema, cleanImportedText, findDuplicate,
    countWords, estimateReadMinutes, estimateReadTimeLabel, buildAcademicCitations,
    renderEditorialMarkdown, renderInterleavedBilingual, tableDataToCsv,
    buildAnkiCsvExport, PinLock, downloadFile
  };
})();
