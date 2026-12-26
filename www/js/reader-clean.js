/* القارئ الأكاديمي الفائق AL-MIZAN V64.0 (Elite Level 2):
   - شريط تقدم حيّ + حساب الوقت المتبقي للقراءة ديناميكياً + حفظ % الإكمال (يُعلّم مقروءاً عند ≥ 85%)
   - بحث داخل النص مع أزرار التنقل (↑ / ↓) وتمييز النتيجة النشطة + مسح تلقائي للتمييز عند الإغلاق
   - تفعيل أزرار الهوامش المرجعية (.fn-ref-btn) + تعريف المصطلحات باللغتين بلمسة واحدة
   - شريط لمس الفقرة الذكي (🔊 اقرأ من هنا • 🔖 اقتباس SM-2 • ✦ اشرح الفقرة • نسخ)
   - تنقل بين الفصول + فهرس عناوين (TOC) + عارض PDF بصري + مؤقت نوم + مسح المحادثة بتأكيد */
window.GoldReader = (() => {
  'use strict';

  const { STORES, put, get, del, escapeHtml, sanitizeUrl, smartClip, renderEditorialMarkdown, estimateReadMinutes, estimateReadTimeLabel, downloadStandaloneArticleFile, copyTextReliable } = window.GoldCore;

  let ctx = null;
  let activeArt = null;
  let originalArt = null;
  let chapterCtx = null;
  let translatedBody = '';
  let translatedTitle = '';
  let domWords = [];
  let activeWordEl = null;
  let findMatches = [];
  let findIdx = -1;
  let selectedParaText = '';
  let selectedParaStartWi = 0;
  let selectedParaIdx = -1;
  let selectedParaContext = '';
  let transViewMode = 'ar';
  const PDF_REV_MAP_KEY = 'mizan_pdf_rev_map_v1';
  let focusReadingOn = false;
  function loadPdfRevMap() { try { return JSON.parse(localStorage.getItem(PDF_REV_MAP_KEY) || '{}'); } catch { return {}; } }
  function savePdfRevPref(docId, val) {
    if (!docId) return;
    try { const m = loadPdfRevMap(); m[docId] = Boolean(val); localStorage.setItem(PDF_REV_MAP_KEY, JSON.stringify(m)); } catch {}
  }
  let lastAiText = '';
  let totalEstMinutes = 1;
  let readTimer = null;
  let pdfDoc = null;
  let pdfPage = 1;
  let pdfZoom = 1.25;
  let pdfMode = false;
  let chatHistory = [];
  let currentSheet = 0;
  let zenActive = false;
  const SLEEP_CYCLE = [0, 10, 20, 30, 'end'];
  let sleepStep = 0;

  function init(appCtx) {
    ctx = appCtx;
    bindEvents();
  }

  function getActiveArticle() { return activeArt; }
  function isOpen() { return Boolean(activeArt && !document.getElementById('readerOverlay').classList.contains('hidden')); }

  function setZenMode(on) {
    zenActive = Boolean(on);
    const ov = document.getElementById('readerOverlay');
    const ex = document.getElementById('rdrExitZenBtn');
    if (ov) ov.classList.toggle('zen-active', zenActive);
    if (ex) ex.classList.toggle('hidden', !zenActive);
    if (zenActive) { goToSheet(0); hideParaBar(); }
  }

  function goToSheet(idx) {
    currentSheet = Math.max(0, Math.min(2, Number(idx) || 0));
    for (let i = 0; i < 3; i++) {
      const s = document.getElementById(`rdrSheet-${i}`);
      if (s) s.classList.toggle('active', i === currentSheet);
    }
    document.querySelectorAll('#rdrTabsBar .seg-tab').forEach((b) => {
      const isAct = Number(b.dataset.rsheet) === currentSheet;
      b.classList.toggle('active', isAct);
      b.setAttribute('aria-selected', String(isAct));
    });
    if (currentSheet !== 0) hideParaBar();
  }

  function clearFindHighlights() {
    findMatches.forEach((w) => { w.el.classList.remove('find-hit', 'find-cur'); });
    findMatches = [];
    findIdx = -1;
    const lbl = document.getElementById('rdrFindCntLbl');
    if (lbl) lbl.textContent = '0/0';
  }

  function focusFindMatch(newIdx) {
    if (!findMatches.length) return;
    if (findIdx >= 0 && findMatches[findIdx]) findMatches[findIdx].el.classList.remove('find-cur');
    findIdx = (newIdx + findMatches.length) % findMatches.length;
    const cur = findMatches[findIdx];
    cur.el.classList.add('find-cur');
    cur.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    document.getElementById('rdrFindCntLbl').textContent = `${findIdx + 1}/${findMatches.length}`;
  }

  function showParaBar(text, startWi) {
    selectedParaText = String(text || '').trim();
    selectedParaStartWi = Number(startWi) || 0;
    if (selectedParaText.length < 6) { hideParaBar(); return; }
    document.getElementById('rdrParaBar').classList.remove('hidden');
  }

  function hideParaBar() {
    selectedParaText = '';
    const bar = document.getElementById('rdrParaBar');
    if (bar) bar.classList.add('hidden');
    document.querySelectorAll('#rdrBody .selected-para').forEach((el) => el.classList.remove('selected-para'));
  }

  function tokenizeWords(container) {
    domWords = [];
    let wi = 0;
    const blocks = container.querySelectorAll('p, li, h2, h3, blockquote');
    blocks.forEach((blk, bIdx) => {
      blk.dataset.bidx = String(bIdx);
      const walker = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT, null);
      const nodes = [];
      let n;
      while ((n = walker.nextNode())) {
        if (n.nodeValue && n.nodeValue.trim() && !n.parentElement.closest('button, script, style')) nodes.push(n);
      }
      nodes.forEach((tn) => {
        const parts = tn.nodeValue.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
          else {
            const sp = document.createElement('span');
            sp.className = 'rd-w';
            sp.dataset.wi = String(wi);
            sp.textContent = part;
            frag.appendChild(sp);
            domWords.push({ wi, text: part, el: sp });
            wi++;
          }
        });
        tn.parentNode.replaceChild(frag, tn);
      });

      if (blk.tagName === 'P' || blk.tagName === 'BLOCKQUOTE' || blk.tagName === 'LI') {
        blk.addEventListener('click', (e) => {
          if (e.target.closest('.gloss-term, .fn-ref-btn, a, button')) return;
          const firstW = blk.querySelector('.rd-w');
          const clickedW = e.target.closest('.rd-w');
          const startWi = clickedW ? Number(clickedW.dataset.wi) : (firstW ? Number(firstW.dataset.wi) : 0);
          const already = blk.classList.contains('selected-para');
          document.querySelectorAll('#rdrBody .selected-para').forEach((el) => el.classList.remove('selected-para'));
          if (already) { hideParaBar(); return; }
          blk.classList.add('selected-para');
          showParaBar(blk.textContent.trim(), startWi);
        });
      }
    });
  }

  function clearAudioVisuals() {
    if (activeWordEl) activeWordEl.classList.remove('word-now');
    activeWordEl = null;
    const bar = document.getElementById('rdrAudioBar');
    if (bar) bar.classList.add('hidden');
  }

  function renderChapterNav() {
    const nav = document.getElementById('rdrChapNavBar');
    if (!nav) return;
    if (!chapterCtx || !Array.isArray(chapterCtx.chapters) || chapterCtx.chapters.length < 2) {
      nav.classList.add('hidden');
      return;
    }
    nav.classList.remove('hidden');
    document.getElementById('rdrPrevChapBtn').disabled = chapterCtx.idx <= 0;
    document.getElementById('rdrNextChapBtn').disabled = chapterCtx.idx >= chapterCtx.chapters.length - 1;
    document.getElementById('rdrChapPosLbl').textContent = `الفصل ${chapterCtx.idx + 1} / ${chapterCtx.chapters.length}`;
  }

  function updateReadingProgressBar() {
    if (!activeArt) return;
    const s0 = document.getElementById('rdrSheet-0');
    const fill = document.getElementById('rdrProgFill');
    if (!s0 || !fill) return;
    const maxS = Math.max(1, s0.scrollHeight - s0.clientHeight);
    const pct = s0.scrollHeight <= s0.clientHeight + 40 ? 100 : Math.min(100, Math.max(0, Math.round((s0.scrollTop / maxS) * 100)));
    fill.style.width = `${pct}%`;
    const remMin = Math.max(0, Math.ceil(totalEstMinutes * (1 - pct / 100)));
    const rtEl = document.getElementById('rdrReadTime');
    if (rtEl) rtEl.textContent = pct >= 95 ? '✓ اكتملت القراءة' : `${estimateReadTimeLabel(activeArt.body || '')} • متبقٍ ~${remMin}د (${pct}%)`;
    if (ctx && ctx.saveProgressPct) ctx.saveProgressPct(activeArt.id, pct);
  }

  function renderArticleBody() {
    if (!activeArt) return;
    setZenMode(false);
    hideParaBar();
    clearFindHighlights();
    const isEn = activeArt.lang === 'en';
    totalEstMinutes = Math.max(1, estimateReadMinutes(activeArt.body || ''));
    document.getElementById('rdrCatPill').textContent = activeArt.category || activeArt.sourceLabel || 'مرجع علمي';
    document.getElementById('rdrReadTime').textContent = estimateReadTimeLabel(activeArt.body || '');
    const titleEl = document.getElementById('rdrTitle');
    titleEl.textContent = activeArt.title || '';
    titleEl.style.direction = isEn ? 'ltr' : 'rtl';
    titleEl.style.textAlign = isEn ? 'left' : 'right';

    const subEl = document.getElementById('rdrMetaLine');
    const metaParts = [activeArt.author, activeArt.year, activeArt.journal, activeArt.doi ? `DOI: ${activeArt.doi}` : ''].filter(Boolean);
    subEl.textContent = metaParts.join(' • ');
    subEl.classList.toggle('hidden', !metaParts.length);

    const bodyEl = document.getElementById('rdrBody');
    if (transViewMode === 'both' && originalArt && translatedBody && window.GoldCore.renderInterleavedBilingual) {
      bodyEl.innerHTML = window.GoldCore.renderInterleavedBilingual(translatedBody, originalArt.body || '');
    } else {
      bodyEl.innerHTML = renderEditorialMarkdown(activeArt.body || '', { autoGlossary: !isEn, highlightKpis: true });
    }
    const hlMap = window.GoldEncyclopedia ? window.GoldEncyclopedia.getDocHighlights(activeArt.id) : {};
    bodyEl.querySelectorAll('p, li, blockquote').forEach((el, pIdx) => {
      el.dataset.pidx = String(pIdx);
      const ann = hlMap[String(pIdx)];
      if (ann && ann.color) el.classList.add(`hl-${ann.color}`);
      if (ann && ann.comment) {
        const tag = document.createElement('span');
        tag.className = 'para-comment-tag';
        tag.textContent = `تعليقك: ${ann.comment}`;
        el.appendChild(tag);
      }
    });
    bodyEl.classList.toggle('ltr-prose', isEn);
    tokenizeWords(bodyEl);

    const heads = Array.from(bodyEl.querySelectorAll('h2, h3'));
    const tocBtn = document.getElementById('rdrTocBtn');
    if (tocBtn) tocBtn.classList.toggle('hidden', heads.length < 2);

    // تفعيل نقرات المصطلحات
    bodyEl.querySelectorAll('.gloss-term').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = el.dataset.gloss;
        const entry = (window.GOLD_OFFLINE_GLOSSARY || []).find((g) => g.ar === key);
        if (!entry) return;
        document.getElementById('glossPopTitle').textContent = `${entry.ar} (${entry.en})`;
        document.getElementById('glossPopBody').innerHTML = `<p>${escapeHtml(entry.def)}</p>${entry.ex ? `<p class="muted-sm" style="margin-top:6px;"><strong>مثال:</strong> ${escapeHtml(entry.ex)}</p>` : ''}`;
        document.getElementById('glossModal').classList.remove('hidden');
      });
    });

    // تفعيل أزرار الهوامش المرجعية (.fn-ref-btn) التي كانت غير مربوطة سابقاً!
    bodyEl.querySelectorAll('.fn-ref-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const label = btn.dataset.fnLabel || 'مرجع خارجي';
        const url = sanitizeUrl(btn.dataset.fnUrl || '');
        document.getElementById('glossPopTitle').textContent = `هامش مرجعي [${btn.dataset.fnNum || ''}]`;
        document.getElementById('glossPopBody').innerHTML = `<p style="margin-bottom:8px;">${escapeHtml(label)}</p>${url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener" class="btn-gold btn-xs">فتح الرابط المرجعي ↗</a>` : ''}`;
        document.getElementById('glossModal').classList.remove('hidden');
      });
    });

    document.getElementById('rdrSaveBtn').textContent = ctx.isSaved(activeArt.id) ? 'محفوظ ✓' : 'حفظ';
    const ext = document.getElementById('rdrExtLink');
    const safeExt = sanitizeUrl(activeArt.url); if (safeExt) { ext.href = safeExt; ext.classList.remove('hidden'); } else ext.classList.add('hidden');
    renderChapterNav();
  }

  function renderChatLog() {
    const box = document.getElementById('rdrChatLog');
    const clrBtn = document.getElementById('rdrClearChatBtn');
    if (clrBtn) clrBtn.classList.toggle('hidden', !chatHistory.length);
    if (!chatHistory.length) {
      box.innerHTML = '<p class="muted-sm">اطرح أي سؤال أكاديمي أو عملي حول هذا الفصل أو البحث.</p>';
      return;
    }
    box.innerHTML = chatHistory.map((m) => `<div class="chat-msg ${m.role === 'user' ? 'chat-u' : 'chat-m'}">${m.role === 'user' ? escapeHtml(m.text) : '<span class="pill" style="margin-bottom:4px; font-size:0.64rem;">رد مولّد بالذكاء</span>' + renderEditorialMarkdown(m.text)}</div>`).join('');
    box.scrollTop = box.scrollHeight;
  }


  function renderRelatedConnections() {
    const box = document.getElementById('rdrRelatedBox');
    if (!box || !activeArt || !window.GoldIntel || !ctx || !ctx.getAllMaterials) return;
    const { materials, ifrs } = window.GoldIntel.findRelatedMaterials(activeArt, ctx.getAllMaterials(), 5);
    box.innerHTML = '';
    if (!materials.length && !ifrs.length) {
      box.innerHTML = '<p class="muted-sm">لا توجد روابط دلالية محلية مباشرة لهذا النص بعد.</p>';
      return;
    }
    if (ifrs.length) {
      const hdr = document.createElement('div');
      hdr.className = 'pal-cat-hdr';
      hdr.textContent = 'معايير دولية مرتبطة بهذا المرجع (أوفلاين):';
      box.appendChild(hdr);
      ifrs.forEach((m) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'rel-card';
        b.innerHTML = `<div style="min-width:0;"><strong style="display:block; font-size:0.83rem;">${escapeHtml(m.name)}</strong><span class="muted-sm">${escapeHtml(m.rule.slice(0, 95))}</span></div><span class="pill" dir="ltr">${escapeHtml(m.code)}</span>`;
        b.addEventListener('click', () => {
          document.getElementById('glossPopTitle').textContent = `${m.code} — ${m.name}`;
          document.getElementById('glossPopBody').innerHTML = `<p>${escapeHtml(m.rule)}</p>`;
          document.getElementById('glossModal').classList.remove('hidden');
        });
        box.appendChild(b);
      });
    }
    if (materials.length) {
      const hdr2 = document.createElement('div');
      hdr2.className = 'pal-cat-hdr';
      hdr2.textContent = 'دراسات ومراجع ذات صلة في مكتبتك (بحث دلالي محلي):';
      box.appendChild(hdr2);
      materials.forEach((mat) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'rel-card';
        b.innerHTML = `<div style="min-width:0;"><strong style="display:block; font-size:0.84rem;">${escapeHtml(mat.title)}</strong><span class="muted-sm">${escapeHtml((mat.subtitle || mat.category || '').slice(0, 90))}</span></div><span class="pill open">فتح ←</span>`;
        b.addEventListener('click', () => open(mat));
        box.appendChild(b);
      });
    }
  }

  function renderNotesSheet() {
    if (!activeArt) return;
    document.getElementById('rdrPersonalNoteInp').value = ctx.getNote(activeArt.id) || '';
    const cits = window.GoldCore.buildAcademicCitations(activeArt);
    document.getElementById('rdrCitationApa').textContent = cits.apa;
    document.getElementById('rdrCitationHarv').textContent = cits.harvard;
  }

  async function open(article, nextChapterCtx = null) {
    try {
      if (!article) return;
      window.GoldAudio.stop();
      clearAudioVisuals();
      hideParaBar();
      clearFindHighlights();
      const revPref = Boolean(loadPdfRevMap()[article.id]);
      let repairedBody = (window.GoldImporters && window.GoldImporters.fixReversedArabicPdfLine)
        ? String(article.body || '').split('\n').map((ln) => window.GoldImporters.fixReversedArabicPdfLine(ln)).join('\n')
        : (article.body || '');
      if (revPref && window.GoldImporters && window.GoldImporters.fixReversedArabicPdfLine) {
        repairedBody = repairedBody.split('\n').map((ln) => window.GoldImporters.fixReversedArabicPdfLine(ln)).join('\n');
      }
      activeArt = { ...article, body: repairedBody };
      originalArt = { ...article, body: repairedBody };
      chapterCtx = nextChapterCtx;
      translatedBody = '';
      translatedTitle = '';
      lastAiText = '';
      pdfDoc = null; pdfPage = 1; pdfMode = false;

      document.getElementById('rdrPdfWrap').classList.add('hidden');
      document.getElementById('rdrBody').classList.remove('hidden');
      document.getElementById('rdrAiOutBox').classList.add('hidden');
      document.getElementById('rdrSaveAiNoteBtn').classList.add('hidden');
      releasePdfResources();
      transViewMode = 'ar';
      document.getElementById('rdrToggleLangBtn').classList.add('hidden');
      const etb0 = document.getElementById('rdrEditTransBtn'); if (etb0) etb0.classList.add('hidden');
      const favBtn0 = document.getElementById('rdrFavBtn');
      if (favBtn0 && ctx && ctx.isFavorite) {
        const isF = ctx.isFavorite(article.id);
        favBtn0.textContent = isF ? '★' : '☆';
        favBtn0.style.color = isF ? 'var(--accent)' : '';
      }
      document.getElementById('rdrFindBar').classList.add('hidden');
      document.getElementById('rdrFindInp').value = '';
      document.getElementById('rdrForeignErrBox').classList.add('hidden');
      setZenMode(false);
      document.getElementById('rdrProgFill').style.width = '0%';

      const rawPdf = await get(STORES.RAW_FILES, article.rawFileId || article.id).catch(() => null);
      const hasRawBin = Boolean(rawPdf && rawPdf.data);
      const pdfBtn = document.getElementById('rdrPdfToggleBtn');
      if (pdfBtn) {
        pdfBtn.classList.toggle('hidden', !hasRawBin);
        pdfBtn.textContent = '📄 PDF';
      }
      const dlOrigBtn = document.getElementById('rdrDownloadOrigBtn');
      if (dlOrigBtn) dlOrigBtn.classList.toggle('hidden', !hasRawBin);
      const splitBtn = document.getElementById('rdrSplitBtn');
      if (splitBtn) { splitBtn.classList.toggle('hidden', !hasRawBin); splitBtn.textContent = 'مزدوج'; }
      const qrBox = document.getElementById('rdrDocQrBox');
      if (qrBox && window.GoldUniversity && window.GoldUniversity.buildDocumentQrSvgDataUrl) {
        const refVal = article.url || article.doi || article.id || article.title;
        qrBox.innerHTML = `<img src="${window.GoldUniversity.buildDocumentQrSvgDataUrl(refVal)}" alt="بطاقة QR للمرجع" style="width:100%; max-width:260px; border-radius:10px; margin-top:6px;" />`;
      }

      const cChat = await get(STORES.CHATS, article.id).catch(() => null);
      chatHistory = (cChat && Array.isArray(cChat.messages)) ? cChat.messages : [];

      const rawSample = `${article.title || ''} ${(article.body || '').slice(0, 450)}`;
      const arChars = (rawSample.match(/[\u0600-\u06FF]/g) || []).length;
      const isForeign = (article.lang === 'en' || arChars < 12) && (article.body || '').trim().length > 40;
      document.getElementById('rdrForeignBar').classList.toggle('hidden', !isForeign);

      if (isForeign) {
        const cached = await get(STORES.AI_CACHE, `trans_v4_1p::${article.id}`).catch(() => null);
        if (cached && cached.completed && cached.body) {
          translatedTitle = cached.title || article.title;
          translatedBody = cached.body;
          activeArt = { ...originalArt, title: translatedTitle, body: translatedBody, lang: 'ar' };
          document.getElementById('rdrToggleLangBtn').classList.remove('hidden');
        const etb = document.getElementById('rdrEditTransBtn'); if (etb) etb.classList.remove('hidden');
          document.getElementById('rdrToggleLangBtn').textContent = 'الأصل EN';
        }
      }

      renderArticleBody();
      renderChatLog();
      renderNotesSheet();
      renderRelatedConnections();
      goToSheet(0);
      document.getElementById('readerOverlay').classList.remove('hidden');
      const s0 = document.getElementById('rdrSheet-0');
      if (s0) s0.scrollTop = 0;

      await ctx.onArticleOpened(article);

      clearInterval(readTimer);
      readTimer = setInterval(() => {
        if (activeArt && !document.hidden && !document.getElementById('readerOverlay').classList.contains('hidden')) {
          ctx.addReadingSeconds(15);
        }
      }, 15000);

      const savedY = ctx.getScroll(article.id);
      if (savedY > 0) setTimeout(() => { if (s0) { s0.scrollTop = savedY; updateReadingProgressBar(); } }, 65);
      else setTimeout(updateReadingProgressBar, 80);

      if (isForeign && !translatedBody && window.GoldGemini && window.GoldGemini.hasGeminiKey()) {
        runTranslateActive(true);
      }
    } catch (err) {
      if (ctx && ctx.showToast) ctx.showToast('تعذر فتح المرجع: ' + (err && err.message ? err.message : err), 'error');
    }
  }


  // #7 تحرير فوري لذاكرة صفحات PDF وCanvas عند الإغلاق أو تبديل الوضع لمنع تسرب الرام على الجوال
  function releasePdfResources() {
    pdfMode = false;
    const c = document.getElementById('rdrPdfCanvas');
    if (c) {
      try {
        const g = c.getContext('2d');
        if (g) g.clearRect(0, 0, c.width || 0, c.height || 0);
        c.width = 0; c.height = 0;
      } catch {}
    }
    if (pdfDoc && typeof pdfDoc.destroy === 'function') {
      try { pdfDoc.destroy(); } catch {}
    }
    pdfDoc = null;
    const wrap = document.getElementById('rdrPdfWrap');
    if (wrap) wrap.classList.add('hidden');
  }

  function close() {
    clearInterval(readTimer); readTimer = null;
    if (activeArt) {
      const s0 = document.getElementById('rdrSheet-0');
      if (s0) ctx.saveScroll(activeArt.id, Math.round(s0.scrollTop));
    }
    window.GoldAudio.stop();
    clearAudioVisuals();
    hideParaBar();
    clearFindHighlights();
    releasePdfResources();
    activeArt = null;
    chapterCtx = null;
    document.getElementById('readerOverlay').classList.add('hidden');
  }

  async function runTranslateActive(isAuto = false) {
    if (!originalArt) return;
    const btn = document.getElementById('rdrTranslateNowBtn');
    const errBox = document.getElementById('rdrForeignErrBox');
    const targetId = originalArt.id;
    errBox.classList.add('hidden');
    btn.disabled = true;
    btn.textContent = 'جاري الترجمة...';
    if (isAuto) ctx.showToast('جاري الترجمة العلمية التلقائية للعربية...', 'info');
    try {
      const res = await window.GoldGemini.translateChunkedResumable(originalArt, (m) => { btn.textContent = m; });
      if (!activeArt || activeArt.id !== targetId) return;
      translatedTitle = res.title || originalArt.title;
      translatedBody = res.body;
      activeArt = { ...originalArt, title: translatedTitle, body: translatedBody, lang: 'ar', source: `${originalArt.source || originalArt.sourceLabel || ''} • مترجم ✓` };
      await ctx.saveOffline(activeArt, true);
      renderArticleBody();
      const tgl = document.getElementById('rdrToggleLangBtn');
      tgl.classList.remove('hidden'); tgl.textContent = 'الأصل EN';
      ctx.showToast('تمت الترجمة وحُفظت أوفلاين ✓', 'success');
    } catch (err) {
      errBox.classList.remove('hidden');
      document.getElementById('rdrForeignErrText').textContent = err.message || 'تعذر الاتصال بمزود الذكاء الاصطناعي.';
    } finally {
      btn.disabled = false;
      btn.textContent = '🌐 ترجمة للعربية';
    }
  }

  async function renderPdfPage(num) {
    if (!pdfDoc) return;
    pdfPage = Math.max(1, Math.min(pdfDoc.numPages, Number(num) || 1));
    const page = await pdfDoc.getPage(pdfPage);
    const vp = page.getViewport({ scale: pdfZoom });
    const c = document.getElementById('rdrPdfCanvas');
    c.width = vp.width; c.height = vp.height;
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    document.getElementById('pdfPageInfoLbl').textContent = `${pdfPage} / ${pdfDoc.numPages}`;
    document.getElementById('pdfJumpPageInp').value = String(pdfPage);
  }

  function updateAudioUI(st) {
    const bar = document.getElementById('rdrAudioBar');
    if (st.isPlaying || st.isPaused) bar.classList.remove('hidden');
    document.getElementById('audPlayPauseBtn').textContent = st.isPlaying ? '❚❚ إيقاف' : '▶ تشغيل';
    document.getElementById('audChunkProg').textContent = `${Math.min(st.totalChunks || 0, (st.chunkIdx || 0) + 1)}/${st.totalChunks || 0}`;
    const off = document.getElementById('audSyncOffsetBadge');
    if (off && typeof st.manualSyncOffsetSec === 'number') {
      const ms = Math.round(st.manualSyncOffsetSec * 1000);
      off.textContent = `${ms > 0 ? '+' : ''}${ms}ms`;
    }
    const sl = document.getElementById('audSleepBtn');
    if (sl) {
      sl.textContent = st.sleepOnArticleEnd ? 'نهاية' : (st.sleepMinutes ? `${st.sleepMinutes}د` : 'نوم');
      sl.classList.toggle('ai-on', Boolean(st.sleepMinutes || st.sleepOnArticleEnd));
    }
  }

  function onWordActive(payload) {
    if (!payload || !domWords.length) return;
    if (activeArt && ctx && ctx.saveAudioWord) ctx.saveAudioWord(activeArt.id, payload.wi);
    const item = domWords[payload.wi];
    if (!item || !item.el) return;
    if (activeWordEl) activeWordEl.classList.remove('word-now');
    activeWordEl = item.el;
    activeWordEl.classList.add('word-now');
    const rect = activeWordEl.getBoundingClientRect();
    if (rect.top < 140 || rect.bottom > window.innerHeight - 160) {
      activeWordEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function startPlaybackFrom(startWi = 0) {
    if (!activeArt) return;
    const plain = domWords.length ? domWords.map((w) => w.text).join(' ') : (activeArt.body || '');
    if (!plain || plain.trim().length < 10) { ctx.showToast('لا يوجد نص لقراءته صوتياً.', 'warning'); return; }
    document.getElementById('rdrAudioBar').classList.remove('hidden');
    window.GoldAudio.startWordSyncedPlayback({ title: activeArt.title, articleId: activeArt.id, plainText: plain, startWordIdx: startWi });
  }

  function bindEvents() {
    document.getElementById('rdrBackBtn').addEventListener('click', close);
    const zBtn = document.getElementById('rdrZenBtn');
    if (zBtn) zBtn.addEventListener('click', () => setZenMode(!zenActive));
    const ezBtn = document.getElementById('rdrExitZenBtn');
    if (ezBtn) ezBtn.addEventListener('click', () => setZenMode(false));

    // حفظ تلقائي لموضع القراءة وإيقاف الصوت بنظافة عند الانتقال للخلفية (البند 76)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && activeArt) {
        const s0 = document.getElementById('rdrSheet-0');
        if (s0 && ctx && ctx.saveScroll) ctx.saveScroll(activeArt.id, Math.round(s0.scrollTop));
      }
    });

    document.querySelectorAll('#rdrTabsBar .seg-tab').forEach((b) => b.addEventListener('click', () => goToSheet(Number(b.dataset.rsheet))));

    let scrollTick = null;
    document.getElementById('rdrSheet-0').addEventListener('scroll', () => {
      if (scrollTick) return;
      scrollTick = requestAnimationFrame(() => { scrollTick = null; updateReadingProgressBar(); });
    });

    document.getElementById('rdrFontMinusBtn').addEventListener('click', () => ctx.nudgeFont(-1));
    const repBtn = document.getElementById('rdrRepairPdfBtn');
    if (repBtn) repBtn.addEventListener('click', () => {
      if (!activeArt || !window.GoldImporters || !window.GoldImporters.fixReversedArabicPdfLine) return;
      activeArt.body = String(activeArt.body || '').split('\n').map((ln) => window.GoldImporters.fixReversedArabicPdfLine(ln)).join('\n');
      savePdfRevPref(activeArt.id, true);
      renderArticleBody();
      ctx.showToast('تم عكس النص العربي وحفظ التفضيل تلقائياً لهذا الملف ✓', 'success');
    });
    document.getElementById('rdrFontPlusBtn').addEventListener('click', () => ctx.nudgeFont(1));

    // بحث داخل النص مع أزرار السابق/التالي والتنظيف التلقائي عند الإغلاق!
    document.getElementById('rdrFindToggleBtn').addEventListener('click', () => {
      const bar = document.getElementById('rdrFindBar');
      const willOpen = bar.classList.contains('hidden');
      bar.classList.toggle('hidden', !willOpen);
      if (willOpen) {
        document.getElementById('rdrFindInp').focus();
      } else {
        document.getElementById('rdrFindInp').value = '';
        clearFindHighlights();
      }
    });
    document.getElementById('rdrFindCloseBtn').addEventListener('click', () => {
      document.getElementById('rdrFindBar').classList.add('hidden');
      document.getElementById('rdrFindInp').value = '';
      clearFindHighlights();
    });
    document.getElementById('rdrFindInp').addEventListener('input', (e) => {
      const q = window.GoldCore.normalizeArabic(e.target.value.trim());
      clearFindHighlights();
      if (q.length < 2) return;
      findMatches = domWords.filter((w) => window.GoldCore.normalizeArabic(w.text).includes(q));
      findMatches.forEach((w) => w.el.classList.add('find-hit'));
      if (findMatches.length) focusFindMatch(0);
    });
    document.getElementById('rdrFindPrevBtn').addEventListener('click', () => focusFindMatch(findIdx - 1));
    document.getElementById('rdrFindNextBtn').addEventListener('click', () => focusFindMatch(findIdx + 1));

    document.getElementById('rdrTocBtn').addEventListener('click', () => {
      const heads = Array.from(document.querySelectorAll('#rdrBody h2, #rdrBody h3'));
      const box = document.getElementById('tocListBox');
      box.innerHTML = '';
      if (!heads.length) box.innerHTML = '<p class="muted-sm">لا توجد عناوين فرعية في هذا النص.</p>';
      heads.forEach((h, idx) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'mt-card';
        b.style.cssText = 'text-align:right; cursor:pointer; font-family:inherit; width:100%; font-weight:800;';
        b.textContent = `${idx + 1}. ${h.textContent.trim()}`;
        b.addEventListener('click', () => {
          document.getElementById('tocModal').classList.add('hidden');
          goToSheet(0);
          h.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        box.appendChild(b);
      });
      document.getElementById('tocModal').classList.remove('hidden');
    });
    document.getElementById('closeTocBtn').addEventListener('click', () => document.getElementById('tocModal').classList.add('hidden'));

    document.getElementById('paraReadHereBtn').addEventListener('click', () => { const wi = selectedParaStartWi; hideParaBar(); startPlaybackFrom(wi); });
    document.getElementById('paraSaveQuoteBtn').addEventListener('click', async () => {
      if (!activeArt || !selectedParaText) return;
      const qStem = smartClip(activeArt.title, 48);
      const cardTxt = `س: ما الفكرة أو القاعدة المستخلصة من «${qStem}»؟\nج: ${selectedParaText}`;
      await ctx.saveExcerpt({ id: 'exc-' + Date.now(), articleId: activeArt.id, articleTitle: activeArt.title, text: cardTxt, createdAt: Date.now() });
      hideParaBar();
      ctx.showToast('تم تحويل الفقرة إلى بطاقة استرجاع نشط (SM-2) ✓', 'success');
    });
    document.getElementById('paraExplainBtn').addEventListener('click', async () => {
      if (!activeArt || !selectedParaText) return;
      const snippet = selectedParaText; hideParaBar(); goToSheet(1);
      const out = document.getElementById('rdrAiOutBox'), stopB = document.getElementById('rdrStopAiBtn'), saveBtn = document.getElementById('rdrSaveAiNoteBtn');
      out.classList.remove('hidden'); stopB.classList.remove('hidden'); saveBtn.classList.add('hidden');
      out.innerHTML = '<div class="skel-card"><div class="skel-line w-80"></div><div class="skel-line w-100"></div><div class="skel-line w-60"></div></div>';
      try {
        const res = await window.GoldGemini.streamOrCall({
          prompt: `اشرح هذه الفقرة من المرجع «${activeArt.title}» شرحاً محاسبياً/اقتصادياً دقيقاً ومبسطاً مع مثال رقمي قصير إن أمكن:\n\n«${snippet}»`,
          onStream: (t) => { out.innerHTML = renderEditorialMarkdown(t); }
        });
        lastAiText = res.text; out.innerHTML = '<div class="pill" style="margin-bottom:8px;">🤖 تحليل مولّد بالذكاء الاصطناعي (للاستئناس والمراجعة)</div>' + renderEditorialMarkdown(res.text); saveBtn.classList.remove('hidden');
      } catch (err) { out.innerHTML = `<p class="err-text">${escapeHtml(err.message)}</p>`; }
      finally { stopB.classList.add('hidden'); }
    });
    document.getElementById('paraCopyBtn').addEventListener('click', async () => { if (selectedParaText) { await copyTextReliable(selectedParaText); hideParaBar(); ctx.showToast('تم نسخ الفقرة ✓', 'success'); } });
    document.getElementById('paraCloseBtn').addEventListener('click', hideParaBar);

    document.getElementById('rdrPrevChapBtn').addEventListener('click', () => { if (chapterCtx && chapterCtx.idx > 0 && chapterCtx.onSelectChapter) chapterCtx.onSelectChapter(chapterCtx.idx - 1); });
    document.getElementById('rdrNextChapBtn').addEventListener('click', () => { if (chapterCtx && chapterCtx.idx + 1 < chapterCtx.chapters.length && chapterCtx.onSelectChapter) chapterCtx.onSelectChapter(chapterCtx.idx + 1); });
    document.getElementById('rdrJumpAiCfgBtn').addEventListener('click', () => { close(); ctx.openAiSettings(); });

    document.getElementById('rdrSaveBtn').addEventListener('click', async () => {
      if (!activeArt) return;
      await ctx.saveOffline(activeArt, false);
      document.getElementById('rdrSaveBtn').textContent = 'محفوظ ✓';
      ctx.showToast('تم الحفظ في مكتبتك الأوفلاين ✓', 'success');
    });

    document.getElementById('rdrListenBtn').addEventListener('click', () => {
      if (!activeArt) return;
      const st = window.GoldAudio.getState();
      if (st.isPlaying) { window.GoldAudio.pause(); return; }
      if (st.isPaused && st.articleId === activeArt.id) { window.GoldAudio.resumeOrToggle(); return; }
      const resumeWi = (ctx && ctx.getAudioWord) ? ctx.getAudioWord(activeArt.id) : 0;
      startPlaybackFrom(resumeWi > 0 && resumeWi < domWords.length - 5 ? resumeWi : 0);
    });

    document.getElementById('audPlayPauseBtn').addEventListener('click', () => window.GoldAudio.resumeOrToggle());
    document.getElementById('audPrevBtn').addEventListener('click', () => window.GoldAudio.prevChunk());
    document.getElementById('audNextBtn').addEventListener('click', () => window.GoldAudio.nextChunk());
    document.getElementById('audStopBtn').addEventListener('click', () => { window.GoldAudio.stop(); clearAudioVisuals(); });
    const audBmBtn = document.getElementById('audBookmarkBtn');
    if (audBmBtn) audBmBtn.addEventListener('click', async () => {
      if (!activeArt) return;
      const curTxt = (activeWordEl && activeWordEl.closest && activeWordEl.closest('p, li, blockquote'))
        ? activeWordEl.closest('p, li, blockquote').textContent.trim().slice(0, 320)
        : smartClip(activeArt.body || activeArt.title, 220);
      await ctx.saveExcerpt({ id: 'audbm-' + Date.now(), articleId: activeArt.id, articleTitle: activeArt.title, text: `🎧 إشارة سمعية: ${curTxt}`, createdAt: Date.now() });
      ctx.showToast('تم حفظ إشارة سمعية للفقرة الحالية دون إيقاف الصوت ✓', 'success');
    });
    document.getElementById('audSpeedSel').addEventListener('change', (e) => window.GoldAudio.setSpeed(Number(e.target.value)));
    document.getElementById('audSyncMinusBtn').addEventListener('click', () => window.GoldAudio.nudgeSyncOffset(-0.15));
    document.getElementById('audSyncPlusBtn').addEventListener('click', () => window.GoldAudio.nudgeSyncOffset(0.15));
    document.getElementById('audBtToggleBtn').addEventListener('click', (e) => { const on = window.GoldAudio.toggleBluetoothComp(); e.target.classList.toggle('ai-on', on); ctx.showToast(on ? 'تعويض البلوتوث مفعّل' : 'تعويض البلوتوث متوقف', 'info'); });
    document.getElementById('audSleepBtn').addEventListener('click', () => {
      sleepStep = (sleepStep + 1) % SLEEP_CYCLE.length;
      const v = window.GoldAudio.setSleepTimer(SLEEP_CYCLE[sleepStep]);
      ctx.showToast(v === 'end' ? 'مؤقت النوم: عند نهاية الفصل' : (v ? `مؤقت النوم: ${v} دقيقة` : 'تم إيقاف مؤقت النوم'), 'info');
    });

    document.getElementById('rdrTranslateNowBtn').addEventListener('click', () => runTranslateActive(false));
    document.getElementById('rdrToggleLangBtn').addEventListener('click', (e) => {
      if (!originalArt || !translatedBody) return;
      if (transViewMode === 'ar') { transViewMode = 'both'; activeArt = { ...originalArt, title: translatedTitle, body: translatedBody, lang: 'ar' }; e.target.textContent = 'الأصل EN'; }
      else if (transViewMode === 'both') { transViewMode = 'orig'; activeArt = { ...originalArt }; e.target.textContent = 'العربية AR'; }
      else { transViewMode = 'ar'; activeArt = { ...originalArt, title: translatedTitle, body: translatedBody, lang: 'ar' }; e.target.textContent = 'معاً (أصل+ترجمة)'; }
      renderArticleBody();
    });

    const editTrBtn = document.getElementById('rdrEditTransBtn');
    if (editTrBtn) editTrBtn.addEventListener('click', async () => {
      if (!activeArt || !translatedBody) { ctx.showToast('ترجم المرجع أولاً لتعديل الترجمة.', 'info'); return; }
      const edited = await ctx.openCustomDialog({
        title: 'تصحيح وحفظ الترجمة العربية (الأصل يبقى سليماً)',
        message: 'عدّل النص العربي أدناه وسيُحفظ في طبقة الترجمة دون مساس بالملف الأصلي:',
        inputs: [{ placeholder: 'النص المترجم...', value: translatedBody.slice(0, 4000) }],
        okLabel: 'حفظ الترجمة ✓'
      });
      if (!edited) return;
      translatedBody = edited;
      activeArt = { ...originalArt, title: translatedTitle, body: translatedBody, lang: 'ar' };
      await put(STORES.AI_CACHE, { key: `trans_v4_1p::${originalArt.id}`, title: translatedTitle, body: translatedBody, completed: true, meta: 'ترجمة محرّرة يدوياً ✓' }).catch(() => {});
      renderArticleBody();
      ctx.showToast('تم حفظ تعديلات الترجمة بأمان (الملف الأصلي محفوظ دون تغيير) ✓', 'success');
    });

    const editCopyBtn = document.getElementById('rdrEditCopyBtn');
    if (editCopyBtn) editCopyBtn.addEventListener('click', async () => {
      if (!activeArt) return;
      const newTitle = await ctx.openCustomDialog({
        title: 'إنشاء نسخة قابلة للتعديل (يحفظ الأصل دون تغيير)',
        inputs: [{ placeholder: 'عنوان النسخة المعدّلة...', value: `${activeArt.title} (نسخة دراسية)` }],
        okLabel: 'إنشاء نسخة ✓'
      });
      if (!newTitle) return;
      await put(STORES.SAVED, { ...activeArt, id: `copy-${Date.now()}`, copiedFromId: activeArt.id, title: newTitle, updatedAt: Date.now(), revisionNote: `نسخة معدّلة (${new Date().toLocaleDateString('ar')})` });
      if (ctx && ctx.reloadVault) await ctx.reloadVault();
      ctx.showToast('تم إنشاء نسخة دراسية مستقلة وحفظ الأصل دون تغيير ✓', 'success');
    });

    const wSel = document.getElementById('rdrWidthSel');
    if (wSel) wSel.addEventListener('change', (e) => {
      document.querySelectorAll('.rdr-inner').forEach((el) => {
        el.classList.remove('w-narrow', 'w-wide');
        if (e.target.value === 'narrow') el.classList.add('w-narrow');
        else if (e.target.value === 'wide') el.classList.add('w-wide');
      });
    });

    const bgSel = document.getElementById('rdrBgSel');
    if (bgSel) bgSel.addEventListener('change', (e) => {
      const ov = document.getElementById('readerOverlay');
      if (!ov) return;
      ov.classList.remove('rbg-paper', 'rbg-cream', 'rbg-night');
      if (e.target.value) ov.classList.add(`rbg-${e.target.value}`);
    });

    const favBtn = document.getElementById('rdrFavBtn');
    if (favBtn) favBtn.addEventListener('click', () => {
      if (!activeArt || !ctx || !ctx.toggleFavorite) return;
      const nowFav = ctx.toggleFavorite(activeArt.id);
      favBtn.textContent = nowFav ? '★' : '☆';
      favBtn.style.color = nowFav ? 'var(--accent)' : '';
    });

    const focusBtn = document.getElementById('rdrFocusLineBtn');
    if (focusBtn) focusBtn.addEventListener('click', () => {
      focusReadingOn = !focusReadingOn;
      const b = document.getElementById('rdrBody');
      if (b) b.classList.toggle('focus-reading-on', focusReadingOn);
      focusBtn.style.background = focusReadingOn ? 'var(--accent-soft)' : '';
      ctx.showToast(focusReadingOn ? 'تم تفعيل مسطرة القراءة المركّزة ✓' : 'تم إيقاف مسطرة القراءة', 'info');
    });

    const expNbBtn = document.getElementById('rdrExportNotebookBtn');
    if (expNbBtn) expNbBtn.addEventListener('click', () => {
      if (!activeArt) return;
      const cites = window.GoldCore.buildAcademicCitations(activeArt);
      const personalNote = (ctx.getNote && ctx.getNote(activeArt.id)) || '';
      const hlMap = window.GoldEncyclopedia ? window.GoldEncyclopedia.getDocHighlights(activeArt.id) : {};
      const paras = Array.from(document.querySelectorAll('#rdrBody p, #rdrBody li, #rdrBody blockquote'));
      const colorNames = { yellow: 'أصفر', green: 'أخضر', blue: 'أزرق', pink: 'وردي' };
      const lines = [
        `# دفتر دراسة: ${activeArt.title}`,
        `- **التوثيق (APA 7):** ${cites.apa}`,
        `- **تاريخ التصدير:** ${new Date().toLocaleDateString('ar')}`,
        ''
      ];
      if (personalNote) lines.push('## ملاحظتي الشخصية', personalNote, '');
      const hlKeys = Object.keys(hlMap).sort((a, b) => Number(a) - Number(b));
      if (hlKeys.length) {
        lines.push('## التظليلات والتعليقات المرتبطة بالفقرات');
        hlKeys.forEach((k) => {
          const ann = hlMap[k] || {};
          const pTxt = paras[Number(k)] ? paras[Number(k)].textContent.trim().slice(0, 500) : '';
          lines.push(`- **[فقرة ${Number(k) + 1}${ann.color ? ` • تظليل ${colorNames[ann.color] || ann.color}` : ''}]** ${pTxt}`);
          if (ann.comment) lines.push(`  - *تعليقك:* ${ann.comment}`);
        });
      }
      window.GoldCore.downloadFile(lines.join('\n'), `study-notebook-${Date.now()}.md`, 'text/markdown;charset=utf-8');
      ctx.showToast('تم تصدير دفتر دراسة المستند بالكامل ↓', 'success');
    });

    const fsBtn = document.getElementById('rdrFullscreenBtn');
    if (fsBtn) fsBtn.addEventListener('click', () => {
      const ov = document.getElementById('readerOverlay');
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (ov && ov.requestFullscreen) ov.requestFullscreen().catch(() => setZenMode(!zenActive));
      else setZenMode(!zenActive);
    });

    const smartOpenBtn = document.getElementById('paraSmartBtn');
    const smartModal = document.getElementById('paraSmartModal');
    if (smartOpenBtn && smartModal) {
      smartOpenBtn.addEventListener('click', () => {
        if (!selectedParaText) return;
        const prev = document.getElementById('paraSmartPreview');
        if (prev) prev.textContent = smartClip(selectedParaText, 130);
        smartModal.classList.remove('hidden');
      });
    }
    const smartCloseBtn = document.getElementById('closeParaSmartBtn');
    if (smartCloseBtn && smartModal) smartCloseBtn.addEventListener('click', () => smartModal.classList.add('hidden'));

    document.querySelectorAll('.hl-dot[data-hlc]').forEach((dot) => dot.addEventListener('click', () => {
      if (!activeArt || selectedParaIdx < 0 || !window.GoldEncyclopedia) return;
      window.GoldEncyclopedia.setParagraphAnnotation(activeArt.id, selectedParaIdx, { color: dot.dataset.hlc });
      if (smartModal) smartModal.classList.add('hidden');
      renderArticleBody();
      ctx.showToast(dot.dataset.hlc === 'none' ? 'تم مسح التظليل ✓' : 'تم حفظ التظليل في طبقة منفصلة عن الأصل ✓', 'success');
    }));

    document.querySelectorAll('.ps-act[data-psa]').forEach((btn) => btn.addEventListener('click', async () => {
      const act = btn.dataset.psa;
      if (!activeArt || !selectedParaText) return;
      if (smartModal) smartModal.classList.add('hidden');
      hideParaBar();

      const locTag = `${activeArt.title} (فقرة ${selectedParaIdx + 1})`;
      if (act === 'save_note') {
        const cur = ctx.getNote(activeArt.id) || '';
        const merged = (cur ? cur + '\n\n' : '') + `[${locTag}]:\n${selectedParaText}`;
        ctx.saveNote(activeArt.id, merged);
        const inp = document.getElementById('rdrPersonalNoteInp'); if (inp) inp.value = merged;
        ctx.showToast('حُفظت الفقرة في ملاحظاتك الشخصية ✓', 'success');
        return;
      }
      if (act === 'add_comment') {
        const cm = await ctx.openCustomDialog({ title: 'إضافة تعليق شخصي على الفقرة', inputs: [{ placeholder: 'اكتب تعليقك أو ربطك العملي...' }], okLabel: 'حفظ التعليق ✓' });
        if (cm && window.GoldEncyclopedia) {
          window.GoldEncyclopedia.setParagraphAnnotation(activeArt.id, selectedParaIdx, { comment: cm });
          renderArticleBody();
          ctx.showToast('تم حفظ تعليقك على الفقرة (طبقة منفصلة) ✓', 'success');
        }
        return;
      }
      if (act === 'flashcard') {
        const cardTxt = `س: ما القاعدة أو الفكرة في «${smartClip(activeArt.title, 44)}» (فقرة ${selectedParaIdx + 1})؟\nج: ${selectedParaText}`;
        await ctx.saveExcerpt({ id: 'exc-' + Date.now(), articleId: activeArt.id, articleTitle: activeArt.title, text: cardTxt, createdAt: Date.now() });
        ctx.showToast('أُنشئت بطاقة مراجعة SM-2 من الفقرة ✓', 'success');
        return;
      }
      if (act === 'copy_cite') {
        const cites = window.GoldCore.buildAcademicCitations(activeArt);
        const fullQuote = `«${selectedParaText}»\n— المصدر: ${cites.apa} (فقرة ${selectedParaIdx + 1})`;
        await window.GoldCore.copyTextReliable(fullQuote);
        ctx.showToast('تم نسخ الفقرة مع توثيق APA 7 ورقم الفقرة ✓', 'success');
        return;
      }
      if (act === 'export_para') {
        window.GoldCore.downloadFile(`# مقتطف من: ${locTag}\n\n${selectedParaText}\n`, `excerpt-${Date.now()}.md`, 'text/markdown;charset=utf-8');
        ctx.showToast('تم تصدير الفقرة كملف Markdown ↓', 'success');
        return;
      }
      if (act === 'search_lib') { close(); if (ctx.openLibrarySearch) ctx.openLibrarySearch(smartClip(selectedParaText, 36)); return; }
      if (act === 'search_ext') { close(); if (ctx.openExternalSearch) ctx.openExternalSearch(smartClip(selectedParaText, 40)); return; }

      const promptMap = {
        simple: 'اشرح الفقرة المحددة بلغة عربية مبسطة وواضحة.',
        academic: 'قدّم شرحاً أكاديمياً ومهنياً متقدماً للفقرة المحددة وربطها بالمعايير السارية.',
        terms: 'استخرج واشرح جميع المصطلحات المحاسبية والمالية الفنية الواردة في الفقرة (عربي + إنجليزي).',
        examples: 'أعطِ مثالين عمليين واقعيين يوضّحان فكرة الفقرة.',
        entry: 'أعطِ مثالاً محاسبياً رقمياً كاملاً مع القيود اليومية (مدين/دائن) وأثرها على القوائم المالية.',
        workplace: 'اشرح خطوة بخطوة كيفية تطبيق هذه الفقرة عملياً في بيئة العمل المحاسبي/المالي.',
        retranslate: 'أعد ترجمة الفقرة المحددة إلى عربية محاسبية احترافية دقيقة مع الحفاظ على الأرقام ورموز المعايير.',
        summarize: 'لخّص الفقرة المحددة فقط في 2–3 سطور مركّزة دون حذف معناها الجوهري.',
        bullets: 'حوّل الفقرة المحددة إلى نقاط تعليمية منظمة سهلة الحفظ.',
        qa: 'أنشئ 3 أسئلة وأجوبة تعليمية دقيقة مبنية على هذه الفقرة فقط.'
      };
      const fullPrompt = `${promptMap[act] || promptMap.simple}\n\nالمصدر والموضع: ${locTag}\nالسياق المحيط من المستند:\n${selectedParaContext || selectedParaText}\n\nقاعدة إلزامية: ميّز في إجابتك بين: (1) ما يقوله المستند فعلاً، (2) تفسير الذكاء الاصطناعي، (3) أي معلومة خارجية إضافية.`;

      goToSheet(1);
      const outBox = document.getElementById('rdrAiOutBox');
      if (!window.GoldGemini || !window.GoldGemini.hasGeminiKey()) {
        outBox.innerHTML = `<div class="mt-card"><strong>أوفلاين / بلا مفتاح AI:</strong> أضف مفتاح ذكاء من الإعدادات لتشغيل الشرح التفاعلي (${escapeHtml(locTag)}).</div>`;
        return;
      }
      outBox.innerHTML = '<div class="muted-sm">جاري التحليل السياقي للفقرة...</div>';
      try {
        const res = await window.GoldGemini.streamOrCall({ prompt: fullPrompt, onStream: (partial) => { outBox.innerHTML = renderEditorialMarkdown(partial); } });
        lastAiText = res.text;
        outBox.innerHTML = `<span class="pill" style="margin-bottom:6px;">المصدر: ${escapeHtml(locTag)}</span>` + renderEditorialMarkdown(res.text);
        document.getElementById('rdrSaveAiNoteBtn').classList.remove('hidden');
      } catch (err) {
        outBox.innerHTML = `<div class="err-text">${escapeHtml(err.message)}</div>`;
      }
    }));

    const dlOrig = document.getElementById('rdrDownloadOrigBtn');
    if (dlOrig) dlOrig.addEventListener('click', async () => {
      if (!activeArt) return;
      const raw = await get(STORES.RAW_FILES, activeArt.rawFileId || activeArt.id).catch(() => null);
      if (!raw || !raw.data) { ctx.showToast('الملف الأصلي الثنائي غير محفوظ لهذا المرجع.', 'warning'); return; }
      const blob = new Blob([raw.data], { type: raw.mime || 'application/octet-stream' });
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = u; a.download = raw.name || `${(activeArt.title || 'document').slice(0, 48)}.pdf`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 2000);
      ctx.showToast(`تم تنزيل النسخة الأصلية: ${raw.name || 'ملف أصلي'} ↓`, 'success');
    });

    const splitBtnEl = document.getElementById('rdrSplitBtn');
    if (splitBtnEl) splitBtnEl.addEventListener('click', async () => {
      if (!activeArt) return;
      const pdfWrap = document.getElementById('rdrPdfWrap');
      const bodyEl = document.getElementById('rdrBody');
      if (!pdfMode) {
        document.getElementById('rdrPdfToggleBtn').click();
        setTimeout(() => { bodyEl.classList.remove('hidden'); splitBtnEl.textContent = 'نص فقط'; }, 350);
      } else if (bodyEl.classList.contains('hidden')) {
        bodyEl.classList.remove('hidden');
        splitBtnEl.textContent = 'PDF فقط';
      } else {
        bodyEl.classList.add('hidden');
        splitBtnEl.textContent = 'مزدوج';
      }
    });

    document.getElementById('rdrPdfToggleBtn').addEventListener('click', async (e) => {
      if (!activeArt) return;
      if (pdfMode) { releasePdfResources(); document.getElementById('rdrBody').classList.remove('hidden'); e.target.textContent = '📄 PDF'; return; }
      const raw = await get(STORES.RAW_FILES, activeArt.rawFileId || activeArt.id).catch(() => null);
      let rawBuf = raw && raw.data ? raw.data : null;
      if (!rawBuf && raw && raw.fsPath && window.GoldVault.NativeBinFS) rawBuf = await window.GoldVault.NativeBinFS.readBinary(raw.fsPath).catch(() => null);
      if (!rawBuf) { ctx.showToast('ملف PDF الأصلي غير مخزن.', 'warning'); return; }
      ctx.showToast('جاري فتح صفحات PDF...', 'info');
      try {
        if (!window.pdfjsLib && window.GoldImporters && window.GoldImporters.ensurePdfJs) await window.GoldImporters.ensurePdfJs();
        if (window.GoldImporters && window.GoldImporters.getPdfJsMode && window.GoldImporters.getPdfJsMode() === 'local_offline') e.target.textContent = '📄 PDF أوفلاين ✓';
        pdfDoc = await window.pdfjsLib.getDocument({ data: rawBuf.slice(0) }).promise;
        pdfMode = true; document.getElementById('rdrPdfWrap').classList.remove('hidden'); document.getElementById('rdrBody').classList.add('hidden'); e.target.textContent = '📝 النص';
        await renderPdfPage(1);
      } catch (err) { ctx.showToast(err.message || 'تعذر فتح PDF.', 'error'); }
    });
    document.getElementById('pdfPrevPageBtn').addEventListener('click', () => renderPdfPage(pdfPage - 1));
    document.getElementById('pdfNextPageBtn').addEventListener('click', () => renderPdfPage(pdfPage + 1));
    document.getElementById('pdfJumpGoBtn').addEventListener('click', () => renderPdfPage(Number(document.getElementById('pdfJumpPageInp').value) || 1));
    document.getElementById('pdfZoomOutBtn').addEventListener('click', () => { pdfZoom = Math.max(0.7, Number((pdfZoom - 0.2).toFixed(2))); renderPdfPage(pdfPage); });
    document.getElementById('pdfZoomInBtn').addEventListener('click', () => { pdfZoom = Math.min(2.4, Number((pdfZoom + 0.2).toFixed(2))); renderPdfPage(pdfPage); });

    document.querySelectorAll('[data-aitool]').forEach((btn) => btn.addEventListener('click', async () => {
      if (!activeArt) return;
      const tool = btn.dataset.aitool, out = document.getElementById('rdrAiOutBox'), stopB = document.getElementById('rdrStopAiBtn'), saveBtn = document.getElementById('rdrSaveAiNoteBtn');
      out.classList.remove('hidden'); stopB.classList.remove('hidden'); saveBtn.classList.add('hidden');
      out.innerHTML = '<div class="skel-card"><div class="skel-line w-80"></div><div class="skel-line w-100"></div><div class="skel-line w-60"></div></div>';
      const bodyCtx = (activeArt.body || '').slice(0, 6500);
      const estWords = (bodyCtx.match(/\S+/g) || []).length;
      const estSec = Math.max(4, Math.min(25, Math.round(estWords / 120)));
      ctx.showToast(`جاري التحليل (${estWords} كلمة • ~${estSec} ثانية — يمكنك الإيقاف بأي لحظة)`, 'info');
      const prompts = {
        scaffold: `قدّم شرحاً متدرجاً (Cognitive Scaffolding) للمرجع «${activeArt.title}» في 3 مستويات واضحة:\n## المستوى 1: المفهوم المبسّط بلغة يومية\n## المستوى 2: مثال رقمي تطبيقي خطوة بخطوة\n## المستوى 3: الصيغة الأكاديمية الكاملة والربط بالمعايير الدولية IFRS\n\nالنص:\n${bodyCtx}`,
        masters: `قدّم شرحاً أكاديمياً عميقاً بمستوى الماجستير في المحاسبة/الاقتصاد للمرجع «${activeArt.title}»: الفرضيات النظرية، الإطار العلمي، والربط بالمعايير الدولية IFRS.\n\nالنص:\n${bodyCtx}`,
        case: `أنشئ مثالاً رقمياً واقعياً كاملاً مع قيد محاسبي مزدوج متوازن (مدين/دائن) وأثره على القوائم المالية لتطبيق فكرة المرجع «${activeArt.title}».\n\nالنص:\n${bodyCtx}`,
        critique: `قدّم نقداً علمياً رصيناً وحجة مضادة جوهرية للمرجع «${activeArt.title}»: ما نقاط الضعف، وقيود التطبيق، والبدائل النظرية؟\n\nالنص:\n${bodyCtx}`,
        summary: `لخّص المرجع «${activeArt.title}» في 4 محاور: (1) الفكرة المحورية (2) القاعدة أو المنهجية (3) التطبيق والنتائج (4) الخلاصة التنفيذية.\n\nالنص:\n${bodyCtx}`
      };
      try {
        const res = await window.GoldGemini.streamOrCall({ prompt: prompts[tool] || prompts.summary, onStream: (t) => { out.innerHTML = renderEditorialMarkdown(t); } });
        lastAiText = res.text; out.innerHTML = '<div class="pill" style="margin-bottom:8px;">🤖 تحليل مولّد بالذكاء الاصطناعي (للاستئناس والمراجعة)</div>' + renderEditorialMarkdown(res.text); saveBtn.classList.remove('hidden');
      } catch (err) { out.innerHTML = `<p class="err-text">${escapeHtml(err.message)}</p>`; }
      finally { stopB.classList.add('hidden'); }
    }));
    document.getElementById('rdrStopAiBtn').addEventListener('click', () => { window.GoldGemini.stopCurrentStream(); document.getElementById('rdrStopAiBtn').classList.add('hidden'); });
    document.getElementById('rdrSaveAiNoteBtn').addEventListener('click', async () => {
      if (!activeArt || !lastAiText) return;
      const prev = ctx.getNote(activeArt.id) || '';
      const combined = (prev ? prev + '\n\n---\n' : '') + lastAiText.slice(0, 2200);
      await ctx.saveNote(activeArt.id, combined);
      document.getElementById('rdrPersonalNoteInp').value = combined;
      ctx.showToast('أُضيف التحليل إلى ملاحظاتك الشخصية أوفلاين ✓', 'success');
    });

    document.getElementById('rdrChatSendBtn').addEventListener('click', async () => {
      if (!activeArt) return;
      const inp = document.getElementById('rdrChatInput'), q = inp.value.trim(); if (!q) return;
      inp.value = ''; chatHistory.push({ role: 'user', text: q }); renderChatLog();
      try {
        const res = await window.GoldGemini.chatWithArticle(activeArt, chatHistory.slice(0, -1), q);
        chatHistory.push({ role: 'model', text: res.text });
        await put(STORES.CHATS, { articleId: activeArt.id, messages: chatHistory.slice(-20) });
        renderChatLog();
      } catch (err) { chatHistory.push({ role: 'model', text: `⚠️ ${err.message}` }); renderChatLog(); }
    });
    document.getElementById('rdrChatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') document.getElementById('rdrChatSendBtn').click(); });

    document.getElementById('rdrClearChatBtn').addEventListener('click', async () => {
      if (!activeArt || !chatHistory.length) return;
      const ok = await ctx.confirmAction('مسح سجل المحادثة؟', 'سيتم حذف سجل الأسئلة والأجوبة لهذا المرجع فقط.');
      if (!ok) return;
      chatHistory = [];
      await del(STORES.CHATS, activeArt.id).catch(() => {});
      renderChatLog();
      ctx.showToast('تم مسح المحادثة', 'info');
    });

    document.getElementById('saveRdrNoteBtn').addEventListener('click', async () => { if (!activeArt) return; await ctx.saveNote(activeArt.id, document.getElementById('rdrPersonalNoteInp').value.trim()); ctx.showToast('تم حفظ ملاحظتك ✓', 'success'); });
    document.getElementById('rdrAddBookmarkBtn').addEventListener('click', async () => {
      if (!activeArt) return;
      const s0 = document.getElementById('rdrSheet-0');
      const customLbl = ctx.askBookmarkLabel ? await ctx.askBookmarkLabel(smartClip(activeArt.title, 42)) : smartClip(activeArt.title, 42);
      if (!customLbl) return;
      await put(STORES.BOOKMARKS, { id: 'bm-' + Date.now(), articleId: activeArt.id, articleTitle: activeArt.title, label: customLbl, scrollY: s0 ? Math.round(s0.scrollTop) : 0, createdAt: Date.now() });
      await ctx.refreshVault(); ctx.showToast('تم حفظ الإشارة المرجعية ✓', 'success');
    });
    document.getElementById('rdrCopyApaBtn').addEventListener('click', async () => { await copyTextReliable(document.getElementById('rdrCitationApa').textContent); ctx.showToast('تم نسخ APA ✓', 'success'); });
    document.getElementById('rdrCopyHarvBtn').addEventListener('click', async () => { await copyTextReliable(document.getElementById('rdrCitationHarv').textContent); ctx.showToast('تم نسخ Harvard ✓', 'success'); });
    document.getElementById('rdrDlHtmlBtn').addEventListener('click', () => { if (activeArt) { downloadStandaloneArticleFile(activeArt, 'html'); ctx.showToast('تم تنزيل HTML ↓', 'success'); } });
    document.getElementById('rdrDlMdBtn').addEventListener('click', () => { if (activeArt) { downloadStandaloneArticleFile(activeArt, 'md'); ctx.showToast('تم تنزيل Markdown ↓', 'success'); } });
    document.getElementById('rdrCopyAllBtn').addEventListener('click', async () => { if (activeArt) { await copyTextReliable(`${activeArt.title}\n\n${activeArt.body || ''}`); ctx.showToast('تم النسخ ✓', 'success'); } });
    document.getElementById('rdrPrintBtn').addEventListener('click', () => window.print());
    document.getElementById('closeGlossModalBtn').addEventListener('click', () => document.getElementById('glossModal').classList.add('hidden'));
  }

  return { init, open, close, isOpen, getActiveArticle, updateAudioUI, onWordActive };
})();
