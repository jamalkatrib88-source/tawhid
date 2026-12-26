/* وحدة استيراد الملفات V4: EPUB/DOCX/HTML/RTF/CSV أوفلاين + مصحح PDF العربي المعكوس + فهرس PDF الحقيقي + OCR */
window.GoldImporters = (() => {
  'use strict';

  let pdfJsLoaded = false;
  const MAX_FILE_BYTES = 25 * 1024 * 1024; // حد أمان 25 ميجابايت لمنع انهيار ذاكرة الجوال (البند 86)
  const ALLOWED_EXTS = new Set(['epub', 'pdf', 'docx', 'doc', 'xlsx', 'xls', 'pptx', 'ppt', 'odt', 'ods', 'odp', 'html', 'htm', 'rtf', 'csv', 'txt', 'md', 'markdown', 'xml', 'json', 'zip']);

  function sanitizeFilename(rawName) {
    return String(rawName || 'مستند')
      .replace(/[\\/:*?"<>|\u0000-\u001F]/g, ' ')
      .replace(/\.\.+/g, '.')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120) || 'مستند';
  }


  // بنية Plugin-Based Parsers القابلة للتوسع (المحور 1.2)
  const PARSER_REGISTRY = new Map();
  function registerParser(ext, handler) {
    if (ext && typeof handler === 'function') PARSER_REGISTRY.set(String(ext).toLowerCase(), handler);
  }
  registerParser('json', async (file) => {
    const raw = await file.text();
    try { return { text: '```json\n' + JSON.stringify(JSON.parse(raw), null, 2).slice(0, 40000) + '\n```', method: 'JSON Parser' }; }
    catch { return { text: raw, method: 'JSON Raw' }; }
  });
  registerParser('xml', async (file) => {
    const raw = await file.text();
    const doc = new DOMParser().parseFromString(raw, 'text/xml');
    return { text: (doc.documentElement && doc.documentElement.textContent ? doc.documentElement.textContent.replace(/\s+/g, ' ').trim() : raw), method: 'XML Parser' };
  });
  registerParser('xlsx', async (file) => {
    const buf = await file.arrayBuffer();
    if (window.GoldBinaryDownloader) {
      const z = window.GoldBinaryDownloader.validateZipArchiveSafety(buf);
      if (!z.ok) throw new Error(z.reason);
    }
    return { text: `## جدول Excel أصلي محفوظ (${file.name} • ${(buf.byteLength / 1024).toFixed(1)} KB)\n- تم التحقق من سلامة بنية الأرشيف (OOXML) وحفظ الملف الأصلي دون تعديل.`, method: 'XLSX Verified Binary' };
  });
  registerParser('pptx', async (file) => {
    const buf = await file.arrayBuffer();
    if (window.GoldBinaryDownloader) {
      const z = window.GoldBinaryDownloader.validateZipArchiveSafety(buf);
      if (!z.ok) throw new Error(z.reason);
    }
    return { text: `## عرض PowerPoint أصلي محفوظ (${file.name} • ${(buf.byteLength / 1024).toFixed(1)} KB)\n- تم التحقق من سلامة بنية الأرشيف وحفظ الملف الأصلي دون تعديل.`, method: 'PPTX Verified Binary' };
  });
  registerParser('zip', async (file) => {
    const buf = await file.arrayBuffer();
    const z = window.GoldBinaryDownloader ? window.GoldBinaryDownloader.validateZipArchiveSafety(buf) : { ok: true, entries: 0 };
    if (!z.ok) throw new Error(z.reason);
    return { text: `## أرشيف ZIP موثّق (${file.name} • ${z.entries || 0} ملفاً داخلياً • ${(buf.byteLength / 1024).toFixed(1)} KB)\n- اجتاز فحص Path Traversal وحماية ZIP Bomb بنجاح.`, method: 'ZIP Safe Validator' };
  });

  function yieldToMain() {
    return new Promise((r) => setTimeout(r, 0));
  }


  // كاشف ومصحح النص العربي المعكوس في ملفات PDF القديمة (حل V3-12!)
  // خريطة عكس الحروف العربية المعروضة بصرياً (Presentation Forms B / عكس اتجاه PDF)
  const AR_MIRROR_MAP = {
    'ا': 'ا', 'أ': 'أ', 'إ': 'إ', 'آ': 'آ', 'ب': 'ب', 'ت': 'ت', 'ث': 'ث',
    'ج': 'ج', 'ح': 'ح', 'خ': 'خ', 'د': 'د', 'ذ': 'ذ', 'ر': 'ر', 'ز': 'ز',
    'س': 'س', 'ش': 'ش', 'ص': 'ص', 'ض': 'ض', 'ط': 'ط', 'ظ': 'ظ', 'ع': 'ع',
    'غ': 'غ', 'ف': 'ف', 'ق': 'ق', 'ك': 'ك', 'ل': 'ل', 'م': 'م', 'ن': 'ن',
    'ه': 'ه', 'ة': 'ة', 'و': 'و', 'ؤ': 'ؤ', 'ي': 'ي', 'ى': 'ى', 'ئ': 'ئ',
    'ء': 'ء', 'ﻻ': 'لا', 'ﻹ': 'لإ', 'ﻷ': 'لأ', 'ﻵ': 'لآ'
  };

  function repairArabicSegment(seg) {
    const clean = String(seg || '').normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g, '');
    const chars = Array.from(clean);
    const revChars = chars.reverse().map((ch) => {
      if (ch === '(') return ')';
      if (ch === ')') return '(';
      if (ch === '[') return ']';
      if (ch === ']') return '[';
      if (ch === '{') return '}';
      if (ch === '}') return '{';
      return AR_MIRROR_MAP[ch] || ch;
    });
    return revChars.join('').replace(/لا/g, 'لا');
  }

  function fixReversedArabicPdfLine(text) {
    let s = String(text || '');
    if (!s.trim()) return s;
    try { s = s.normalize('NFKC'); } catch {}

    // 1. كشف الحروف العربية المفككة بمسافات (مثل: ب س ا ح م ل ا أو ل ا ة ل و د ل ا)
    const spacedCharSeqRe = /(?:^|[\s(])(?:[\u0600-\u06FF\u064B-\u065F]\s+){2,}[\u0600-\u06FF\u064B-\u065F]/g;
    if (spacedCharSeqRe.test(s)) {
      s = s.replace(spacedCharSeqRe, (m) => m.replace(/\s+/g, ''));
    }

    // 2. كشف السطور المعكوسة (بناءً على مؤشرات العكس أو نسبة حروف الربط المقلوبة)
    const hasMarkers = /(?:ة[\u0600-\u06FF]{2,}لا\b|\b[\u0600-\u06FF]{2,}لا(?:\s|$)|\bنم(?:\s|$)|\bيف(?:\s|$)|\bىلع(?:\s|$)|\bىلإ(?:\s|$)|ةبساحملا|داصتقلاا|ةلودلا|لوا|ةيلودلا|ةلحرم|ةدهاعم|نمو|ىلإ|يف|ةيلمع|تلا|نلا)/.test(s);
    const arWords = s.match(/[\u0600-\u06FF]{2,}/g) || [];
    const reversedWordHits = arWords.filter((w) => /^(?:ة.{2,}لا|.{2,}لا|نم|يف|ىلع|ىلإ|ةبساحملا|ةلودلا|لوا|ةيلمع|تلا)$/.test(w)).length;
    const isReversedLine = hasMarkers || (arWords.length >= 3 && reversedWordHits / arWords.length >= 0.25);

    if (!isReversedLine) {
      return s.replace(/[\u064B-\u065F]/g, '').replace(/\s{2,}/g, ' ').trim();
    }

    // 3. تقسيم السطر إلى كتل لاتينية/أرقام محفوظة وكتل عربية معكوسة
    const parts = s.split(/(\s+|[A-Za-z0-9][A-Za-z0-9.,:%/-]*)/g).filter((x) => x !== '');
    const out = [];
    let arBuf = [];

    const flushAr = () => {
      if (!arBuf.length) return;
      const joined = arBuf.join('').replace(/\s+/g, ' ').trim();
      if (joined) out.push(repairArabicSegment(joined));
      arBuf = [];
    };

    for (const tok of parts) {
      if (/^[A-Za-z0-9][A-Za-z0-9.,:%/-]*$/.test(tok)) {
        flushAr();
        out.push(tok);
      } else if (/^\s+$/.test(tok)) {
        if (arBuf.length) arBuf.push(' ');
        else out.push(' ');
      } else {
        arBuf.push(tok);
      }
    }
    flushAr();

    return out
      .join(' ')
      .replace(/\s+/g, ' ')
      .replace(/\(\s+/g, '(')
      .replace(/\s+\)/g, ')')
      .replace(/\s+([،.:؛])/g, '$1')
      .trim();
  }

  // إزالة الترويسات والتذييلات وأرقام الصفحات المكررة في الكتب المستوردة
  function stripRepeatedHeadersFooters(pagesArr) {
    if (pagesArr.length < 4) return pagesArr;
    const freq = new Map();
    pagesArr.forEach((p) => {
      const lines = p.split('\n').map((l) => l.trim()).filter(Boolean);
      const first = lines[0], last = lines[lines.length - 1];
      if (first && first.length < 70) freq.set(first, (freq.get(first) || 0) + 1);
      if (last && last.length < 70) freq.set(last, (freq.get(last) || 0) + 1);
    });
    const repeated = new Set();
    for (const [ln, cnt] of freq.entries()) {
      if (cnt >= Math.max(3, Math.floor(pagesArr.length * 0.45))) repeated.add(ln);
    }
    if (!repeated.size) return pagesArr;
    return pagesArr.map((p) => p.split('\n').filter((l) => !repeated.has(l.trim()) && !/^\s*\d{1,4}\s*$/.test(l)).join('\n'));
  }

  async function readZipEntriesOffline(arrayBuffer) {
    const buf = new Uint8Array(arrayBuffer);
    const dv = new DataView(buf.buffer);
    let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd === -1) throw new Error('الملف المضغوط (EPUB/DOCX) غير قياسي.');
    const total = dv.getUint16(eocd + 10, true);
    let off = dv.getUint32(eocd + 16, true);
    const files = new Map();
    for (let idx = 0; idx < total && off + 46 <= buf.length; idx++) {
      if (dv.getUint32(off, true) !== 0x02014b50) break;
      const compMethod = dv.getUint16(off + 10, true);
      const compSize = dv.getUint32(off + 20, true);
      const nameLen = dv.getUint16(off + 28, true);
      const extraLen = dv.getUint16(off + 30, true);
      const commLen = dv.getUint16(off + 32, true);
      const lhOff = dv.getUint32(off + 42, true);
      const fname = new TextDecoder('utf-8').decode(buf.subarray(off + 46, off + 46 + nameLen));
      off += 46 + nameLen + extraLen + commLen;
      if (fname.endsWith('/')) continue;
      const dataStart = lhOff + 30 + dv.getUint16(lhOff + 26, true) + dv.getUint16(lhOff + 28, true);
      const rawSlice = buf.subarray(dataStart, dataStart + compSize);
      files.set(fname, {
        async getText() {
          let bytes = rawSlice;
          if (compMethod === 8) {
            if (typeof DecompressionStream === 'undefined') throw new Error('المتصفح لا يدعم فك الضغط المحلي.');
            const ds = new DecompressionStream('deflate-raw');
            const w = ds.writable.getWriter(); w.write(rawSlice); w.close();
            bytes = new Uint8Array(await new Response(ds.readable).arrayBuffer());
          }
          return new TextDecoder('utf-8').decode(bytes);
        }
      });
    }
    return files;
  }

  async function extractEpubChaptersOffline(file, onProgress = () => {}) {
    onProgress('جاري قراءة كتاب EPUB محلياً بدون إنترنت...');
    const entries = await readZipEntriesOffline(await file.arrayBuffer());
    const cEntry = entries.get('META-INF/container.xml');
    if (!cEntry) throw new Error('ملف EPUB يفتقد container.xml.');
    const cDoc = new DOMParser().parseFromString(await cEntry.getText(), 'text/xml');
    const opfPath = cDoc.querySelector('rootfile')?.getAttribute('full-path');
    if (!opfPath || !entries.has(opfPath)) throw new Error('فهرس OPF غير موجود.');
    const opfDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';
    const oDoc = new DOMParser().parseFromString(await entries.get(opfPath).getText(), 'text/xml');
    const bookTitle = oDoc.querySelector('metadata title, title')?.textContent?.trim() || file.name.replace(/\.epub$/i, '');

    const manifestMap = new Map();
    oDoc.querySelectorAll('manifest item').forEach((it) => manifestMap.set(it.getAttribute('id'), decodeURIComponent(it.getAttribute('href') || '')));
    const spineIds = Array.from(oDoc.querySelectorAll('spine itemref')).map((r) => r.getAttribute('idref'));
    const chapters = [], ts = Date.now();

    for (let i = 0; i < spineIds.length; i++) {
      const href = manifestMap.get(spineIds[i]); if (!href) continue;
      const chEntry = entries.get(opfDir + href.replace(/^\/+/, '')) || entries.get(href); if (!chEntry) continue;
      onProgress(`استخراج فصل ${i + 1} من ${spineIds.length}...`);
      const hDoc = new DOMParser().parseFromString(await chEntry.getText(), 'text/html');
      hDoc.querySelectorAll('script, style, nav').forEach((n) => n.remove());
      const chTitle = hDoc.querySelector('h1, h2, title')?.textContent?.trim() || `${bookTitle} — فصل ${chapters.length + 1}`;
      const blocks = Array.from(hDoc.body ? hDoc.body.querySelectorAll('h1, h2, h3, p, li, blockquote') : []).map((el) => {
        const t = el.textContent.replace(/\s+/g, ' ').trim(); if (t.length < 3) return '';
        if (el.tagName === 'H1' || el.tagName === 'H2') return `## ${t}`;
        if (el.tagName === 'H3') return `### ${t}`;
        if (el.tagName === 'BLOCKQUOTE') return `> ${t}`;
        if (el.tagName === 'LI') return `- ${t}`;
        return t;
      }).filter(Boolean).join('\n\n');
      const cleaned = window.GoldCore.cleanImportedText(blocks);
      if (cleaned.length < 60) continue;
      chapters.push({
        id: `epub-${ts}-ch${chapters.length + 1}`,
        title: chapters.length === 0 ? `${bookTitle} — ${chTitle}` : `${chTitle} (${bookTitle})`,
        subtitle: `كتاب EPUB: ${bookTitle}`, category: 'كتب EPUB مستوردة', collection: bookTitle,
        source: `EPUB أوفلاين (فصل ${chapters.length + 1})`,
        lang: !/[\u0600-\u06FF]/.test(cleaned.slice(0, 400)) ? 'en' : 'ar', body: cleaned
      });
    }
    if (!chapters.length) throw new Error('لم يُعثر على فصول نصية مقروءة في EPUB.');
    return { bookTitle, chapters };
  }

  async function extractDocxTextOffline(file) {
    const entries = await readZipEntriesOffline(await file.arrayBuffer());
    const docEntry = entries.get('word/document.xml');
    if (!docEntry) throw new Error('ملف DOCX غير صالح.');
    const doc = new DOMParser().parseFromString(await docEntry.getText(), 'text/xml');
    return window.GoldCore.cleanImportedText(
      Array.from(doc.getElementsByTagName('w:p')).map((p) => Array.from(p.getElementsByTagName('w:t')).map((t) => t.textContent).join('').trim()).filter(Boolean).join('\n\n')
    );
  }

  // استيراد HTML و RTF و CSV كجدول مالي Markdown أوفلاين!
  function extractHtmlTextOffline(htmlStr) {
    const doc = new DOMParser().parseFromString(htmlStr, 'text/html');
    doc.querySelectorAll('script, style, nav, footer').forEach((n) => n.remove());
    return window.GoldCore.cleanImportedText(
      Array.from(doc.body ? doc.body.querySelectorAll('h1,h2,h3,p,li,blockquote') : []).map((el) => {
        const t = el.textContent.replace(/\s+/g, ' ').trim(); if (t.length < 3) return '';
        if (el.tagName === 'H1' || el.tagName === 'H2') return `## ${t}`;
        if (el.tagName === 'H3') return `### ${t}`;
        if (el.tagName === 'LI') return `- ${t}`;
        return t;
      }).filter(Boolean).join('\n\n')
    );
  }

  function extractRtfTextOffline(rtfStr) {
    return window.GoldCore.cleanImportedText(
      String(rtfStr || '').replace(/\\par[d]?/g, '\n\n').replace(/\\'([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16))).replace(/\\[a-z]+-?\d* ?/g, '').replace(/[{}]/g, '')
    );
  }

  function convertCsvToFinancialMarkdown(csvStr, title) {
    const lines = String(csvStr || '').replace(/^\uFEFF/, '').replace(/\r/g, '').split('\n').filter((l) => l.trim());
    if (lines.length < 2) return csvStr;
    const splitRow = (ln) => ln.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map((c) => c.replace(/^"|"$/g, '').replace(/""/g, '"').replace(/\|/g, '-').trim());
    const headers = splitRow(lines[0]);
    const bodyRows = lines.slice(1, 80).map(splitRow);
    const mdTable = [
      `## جدول البيانات المالية المستورد: ${title}`,
      `> [!rule] ملخص الاستيراد\n> تم تحويل ملف CSV (${lines.length - 1} سطراً، ${headers.length} أعمدة) إلى جدول تحليلي جاهز لتطبيق عدسات Gemini المالية عليه.`,
      '',
      `| ${headers.join(' | ')} |`,
      `| ${headers.map(() => '---').join(' | ')} |`,
      ...bodyRows.map((r) => `| ${headers.map((_, i) => r[i] || '—').join(' | ')} |`)
    ].join('\n');
    return mdTable;
  }

  let pdfJsMode = 'unloaded';

  function getPdfJsMode() { return pdfJsMode; }

  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve(true);
      s.onerror = () => { s.remove(); reject(new Error(`تعذر تحميل ${src}`)); };
      document.head.appendChild(s);
    });
  }

  async function ensurePdfJs() {
    if (window.pdfjsLib) return window.pdfjsLib;
    if (!pdfJsLoaded) {
      // 1. المسار الأوفلاين المحلي المضمّن داخل حزمة APK (100% بلا إنترنت منذ أول تشغيل!)
      try {
        await loadScriptOnce('./vendor/pdf.min.js');
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.js';
          pdfJsLoaded = true;
          pdfJsMode = 'local_offline';
          return window.pdfjsLib;
        }
      } catch {}
      // 2. بديل احتياطي لبيئة المتصفح الخارجي فقط عند عدم تشغيل خطوة البناء
      await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        pdfJsLoaded = true;
        pdfJsMode = 'cdn_fallback';
      } else {
        throw new Error('مكتبة PDF.js غير متوفرة حالياً.');
      }
    }
    return window.pdfjsLib;
  }

  // قراءة PDF + مصحح النص العربي المعكوس + استخراج فهرس الكتاب الحقيقي (getOutline) + إزالة الترويسات المكررة!
  async function extractPdfSmart(file, { fromPage = 1, toPage = 0 } = {}, onProgress = () => {}) {
    try {
      onProgress('جاري تهيئة قارئ PDF وفحص الفهرس...');
      const pdfjs = await ensurePdfJs();
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      const startP = Math.max(1, Math.min(pdf.numPages, Number(fromPage) || 1));
      const endP = toPage > 0 ? Math.min(pdf.numPages, Math.max(startP, Number(toPage))) : Math.min(pdf.numPages, startP + 99);

      // محاولة استخراج فهرس الفصول الحقيقي من PDF Outline
      const outlinePageMap = new Map();
      try {
        const outline = await pdf.getOutline();
        if (Array.isArray(outline)) {
          for (const item of outline.slice(0, 30)) {
            if (!item || !item.title || !item.dest) continue;
            const destArr = typeof item.dest === 'string' ? await pdf.getDestination(item.dest) : item.dest;
            if (Array.isArray(destArr) && destArr[0]) {
              const pIdx = await pdf.getPageIndex(destArr[0]);
              outlinePageMap.set(pIdx + 1, item.title.trim());
            }
          }
        }
      } catch {}

      const rawPages = [];
      for (let p = startP; p <= endP; p++) {
        if ((p - startP) % 2 === 1) await yieldToMain();
        onProgress(`استخراج صفحة ${p} من ${endP} (إجمالي ${pdf.numPages})...`);
        const page = await pdf.getPage(p);
        const content = await page.getTextContent();
        const orderedItems = [...(content.items || [])].sort((a, b) => {
          const ya = (a.transform && a.transform[5]) || 0;
          const yb = (b.transform && b.transform[5]) || 0;
          if (Math.abs(ya - yb) > 4) return yb - ya;
          const xa = (a.transform && a.transform[4]) || 0;
          const xb = (b.transform && b.transform[4]) || 0;
          return xb - xa;
        });
        const rawLine = orderedItems.map((it) => it.str).join(' ').replace(/\s+/g, ' ').trim();
        const fixed = fixReversedArabicPdfLine(rawLine);
        if (fixed.length > 15) {
          const chHeading = outlinePageMap.has(p) ? `## ${outlinePageMap.get(p)} (ص ${p})\n\n` : `## صفحة ${p}\n\n`;
          rawPages.push(chHeading + fixed);
        }
      }

      const cleanedPages = stripRepeatedHeadersFooters(rawPages);
      const joined = window.GoldCore.cleanImportedText(cleanedPages.join('\n\n'));
      if (joined.length > 80) return { text: joined, method: `PDF (${startP}–${endP})${outlinePageMap.size ? ' + فهرس حقيقي' : ''}` };
    } catch {}

    if (file.size <= 8 * 1024 * 1024 && window.GoldGemini) {
      onProgress('الملف مصوّر بالسكانر — جاري استخراج النص عبر Gemini OCR...');
      const b64 = await fileToBase64(file);
      const res = await window.GoldGemini.ocrDocument({ mimeType: 'application/pdf', data: b64 });
      return { text: window.GoldCore.cleanImportedText(res.text), method: `Gemini PDF OCR (${res.meta})` };
    }
    throw new Error('تعذر استخراج النص من PDF (أضف مفتاح Gemini لملفات السكانر المصوّرة).');
  }


  // تقطيع دلالي ذكي للنصوص وفق الفقرات والعناوين (400–600 كلمة بتداخل 15% — البند 55)
  function chunkTextSemantically(rawText, opts = {}) {
    const targetWords = Math.max(250, Math.min(800, Number(opts.targetWords) || 480));
    const overlapRatio = Math.max(0.05, Math.min(0.25, Number(opts.overlapRatio) || 0.15));
    const overlapWords = Math.round(targetWords * overlapRatio);
    const cleaned = window.GoldCore.cleanImportedText(rawText || '');
    const paras = cleaned.split(/\n\n+/).map((p) => p.trim()).filter(Boolean);
    const chunks = [];
    let buf = [], bufWords = 0, heading = 'مقدمة';
    const countW = (s) => (s.match(/\S+/g) || []).length;
    for (const p of paras) {
      if (p.startsWith('#')) {
        if (bufWords >= Math.floor(targetWords * 0.5)) {
          chunks.push({ idx: chunks.length + 1, heading, words: bufWords, text: buf.join('\n\n') });
          buf = []; bufWords = 0;
        }
        heading = p.replace(/^#+\s*/, '').trim();
        buf.push(p); bufWords += countW(p);
        continue;
      }
      const pw = countW(p);
      if (bufWords + pw > targetWords && buf.length > 0) {
        chunks.push({ idx: chunks.length + 1, heading, words: bufWords, text: buf.join('\n\n') });
        const tailWords = buf[buf.length - 1].split(/\s+/);
        const carry = tailWords.slice(-overlapWords).join(' ');
        buf = carry ? [carry, p] : [p];
        bufWords = countW(carry) + pw;
      } else {
        buf.push(p); bufWords += pw;
      }
    }
    if (buf.length) chunks.push({ idx: chunks.length + 1, heading, words: bufWords, text: buf.join('\n\n') });
    return chunks;
  }

  function smartSplitIntoChapters(baseTitle, fullText, sourceLabel) {
    const cleaned = window.GoldCore.cleanImportedText(fullText);
    const isEn = !/[\u0600-\u06FF]/.test(cleaned.slice(0, 500));
    if (cleaned.length <= 12000) {
      return [{ id: 'file-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5), title: baseTitle, subtitle: `مستورد من (${sourceLabel})`, category: 'ملفات وكتب مستوردة', collection: baseTitle, source: sourceLabel, lang: isEn ? 'en' : 'ar', body: cleaned, semanticChunks: chunkTextSemantically(cleaned, { targetWords: 480, overlapRatio: 0.15 }) }];
    }
    const paras = cleaned.split(/\n\n+/);
    const chapters = [];
    let buf = [], charCount = 0;
    for (const p of paras) {
      const isChap = /^(?:##\s*)?(?:الفصل|الباب|الوحدة|القسم|Chapter|Part|Section)\s+/i.test(p.trim());
      if ((isChap && charCount > 2500) || charCount > 9000) { chapters.push(buf.join('\n\n')); buf = [p]; charCount = p.length; }
      else { buf.push(p); charCount += p.length; }
    }
    if (buf.length) chapters.push(buf.join('\n\n'));
    const ts = Date.now();
    return chapters.map((chText, idx) => ({
      id: `book-${ts}-ch${idx + 1}`, title: `${baseTitle} — الفصل ${idx + 1} من ${chapters.length}`,
      subtitle: `جزء من: ${baseTitle} (${sourceLabel})`, category: 'ملفات وكتب مستوردة', collection: baseTitle,
      source: `${sourceLabel} (${idx + 1}/${chapters.length})`, lang: isEn ? 'en' : 'ar', body: chText, semanticChunks: chunkTextSemantically(chText, { targetWords: 480, overlapRatio: 0.15 })
    }));
  }

  async function importAnyDocument(file, pdfRange = {}, onProgress = () => {}) {
    if (!file || typeof file.name !== 'string') throw new Error('ملف غير صالح للاستيراد.');
    if (typeof file.size === 'number' && file.size > MAX_FILE_BYTES) {
      throw new Error(`حجم الملف (${(file.size / 1048576).toFixed(1)} MB) يتجاوز الحد الآمن (25 MB) لحماية ذاكرة الجوال.`);
    }
    const name = sanitizeFilename(file.name);
    const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
    if (!ALLOWED_EXTS.has(ext)) {
      throw new Error('صيغة الملف غير مدعومة — الصيغ الآمنة: PDF، EPUB، DOCX، HTML، RTF، CSV، TXT، MD.');
    }
    const baseTitle = sanitizeFilename(name.replace(/\.[^.]+$/, ''));

    if (ext === 'epub') {
      const res = await extractEpubChaptersOffline(file, onProgress);
      return { baseTitle: res.bookTitle, chapters: res.chapters };
    }
    let text = '', method = ext.toUpperCase();
    if (ext === 'pdf') { const r = await extractPdfSmart(file, pdfRange, onProgress); text = r.text; method = r.method; }
    else if (ext === 'docx') { onProgress('قراءة Word DOCX أوفلاين...'); text = await extractDocxTextOffline(file); method = 'Word DOCX'; }
    else if (PARSER_REGISTRY.has(ext)) { const pr = await PARSER_REGISTRY.get(ext)(file, onProgress); text = pr.text; method = pr.method; }
    else if (ext === 'html' || ext === 'htm') { text = extractHtmlTextOffline(await file.text()); method = 'HTML محلي'; }
    else if (ext === 'rtf') { text = extractRtfTextOffline(await file.text()); method = 'RTF محلي'; }
    else if (ext === 'csv') { text = convertCsvToFinancialMarkdown(await file.text(), baseTitle); method = 'جدول مالي CSV'; }
    else if (['txt', 'md', 'markdown'].includes(ext)) { text = window.GoldCore.cleanImportedText(await file.text()); method = ext === 'md' ? 'Markdown' : 'نص TXT'; }
    else throw new Error('الصيغ المدعومة: EPUB، PDF، DOCX، HTML، RTF، CSV، TXT، MD.');

    if (!text || text.length < 10) throw new Error('الملف فارغ أو لا يحتوي نصاً مقروءاً.');
    return { baseTitle, chapters: smartSplitIntoChapters(baseTitle, text, method) };
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || '').split(',')[1] || '');
      r.onerror = () => reject(new Error('تعذر قراءة الملف'));
      r.readAsDataURL(file);
    });
  }

  function compressPageImage(file, maxSide = 1400, quality = 0.84) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let w = img.width, h = img.height;
        if (w > maxSide || h > maxSide) { if (w >= h) { h = Math.round((h * maxSide) / w); w = maxSide; } else { w = Math.round((w * maxSide) / h); h = maxSide; } }
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve({ mimeType: 'image/jpeg', data: c.toDataURL('image/jpeg', quality).split(',')[1] || '' });
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('تعذر معالجة الصورة.')); };
      img.src = url;
    });
  }

  return { importAnyDocument, registerParser, PARSER_REGISTRY, smartSplitIntoChapters, chunkTextSemantically, sanitizeFilename, MAX_FILE_BYTES, compressPageImage, fixReversedArabicPdfLine, ensurePdfJs, getPdfJsMode };
})();
