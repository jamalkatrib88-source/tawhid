/* وحدة تحكم الأقسام الثمانية، الرف المرجعي اليومي، والفصول والكتب الحية AL-MIZAN V82.5 (مفصولة من app.js) */
window.GoldUISections = (() => {
  'use strict';

  const { escapeHtml, smartClip, wrapBiDiHtml } = window.GoldCore;
  let C = null;
  let activeDisc = null;
  let secBooksPage = 1, secBooksLive = [], secBooksLoadedFor = '';
  let secPapersPage = 1, secPapersLive = [], secPapersLoadedFor = '';


  // #26 رفّك المرجعي اليومي (أهم المراجع المثبّتة/المفضلة في أعلى الرئيسية بنقرة واحدة)
  function renderPinnedShelf() {
    const host = document.getElementById('pinnedShelfBox');
    if (!host) return;
    const favIds = Array.isArray(C.getPrefs().favoriteIds) ? C.getPrefs().favoriteIds : [];
    if (!favIds.length) { host.classList.add('hidden'); host.innerHTML = ''; return; }
    const pool = [...C.getSaved(), ...C.getBuiltInEssays()];
    const pinned = favIds.map((id) => pool.find((x) => x.id === id)).filter(Boolean).slice(0, 5);
    if (!pinned.length) { host.classList.add('hidden'); host.innerHTML = ''; return; }
    host.classList.remove('hidden');
    host.innerHTML = `<div class="row-between" style="margin-bottom:6px;"><strong style="font-size:0.82rem; color:var(--accent-ink);">★ رفّك المرجعي اليومي (${pinned.length})</strong><span class="muted-sm">وصول فوري للمراجع المفضّلة</span></div><div class="chips-row pinned-chips"></div>`;
    const row = host.querySelector('.pinned-chips');
    pinned.forEach((art) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'f-chip';
      btn.textContent = `★ ${smartClip(art.title, 34)}`;
      btn.addEventListener('click', () => window.GoldReader.open(art));
      row.appendChild(btn);
    });
  }

  function refreshActiveSection() {
    if (!activeDisc) return;
    const booksActive = document.getElementById('stab-books') && document.getElementById('stab-books').classList.contains('active');
    C.showToast('جاري التحديث الحي من المصادر الأكاديمية...', 'info');
    if (booksActive) loadMoreSectionBooks(true, true);
    else loadMoreSectionPapers(true, true);
  }


  function renderSectionsHome() {
    renderPinnedShelf();
    C.renderPersonalShortcuts();
    C.renderVisualIntelPanel();
    const cont = document.getElementById('continueCard');
    const recentItems = C.getHistory().filter((h) => h && h.article).slice(0, 2);
    if (recentItems.length) {
      cont.classList.remove('hidden');
      cont.innerHTML = '<div class="row-between" style="margin-bottom:6px;"><strong style="font-size:0.86rem; color:var(--accent-ink);">📌 تابع من حيث توقفت</strong><span class="muted-sm">آخر القراءات</span></div><div class="continue-grid"></div>';
      const cg = cont.querySelector('.continue-grid');
      recentItems.forEach((h) => {
        const art = h.article;
        const pct = Math.min(100, Number((C.getPrefs().progressMap || {})[art.id]) || ((C.getPrefs().readIds || []).includes(art.id) ? 100 : 10));
        const itemEl = document.createElement('div'); itemEl.className = 'cont-item';
        itemEl.innerHTML = `<div class="row-between"><strong style="font-size:0.86rem; flex:1; min-width:0;">${wrapBiDiHtml(escapeHtml(smartClip(art.title, 54)))}</strong><span class="pill ${pct >= 85 ? 'open' : ''}">${pct}%</span></div><div class="sec-prog-track"><div class="sec-prog-fill" style="width:${pct}%; background:${pct >= 85 ? 'var(--green)' : 'var(--accent)'};"></div></div>`;
        itemEl.addEventListener('click', () => { const full = art._refOnly ? (getAllLocalMaterials().find((x) => x.id === art.id) || art) : art; if (full.isFullBook) openFullBookChapters(full); else window.GoldReader.open(full); });
        cg.appendChild(itemEl);
      });
    } else cont.classList.add('hidden');

    const grid = document.getElementById('sectionsGrid'); grid.innerHTML = '';
    const mode = C.getPrefs().homeViewMode || 'grid';
    document.querySelectorAll('#homeViewSwitch .vs-btn').forEach((b) => b.classList.toggle('active', b.dataset.vm === mode));

    if (mode === 'timeline') {
      grid.className = '';
      grid.innerHTML = `<div class="card" style="padding:13px;">${window.GoldIntel.buildActivityTimelineHtml(C.getHistory(), C.getPrefs())}</div>`;
      grid.querySelectorAll('[data-tl-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.tlId;
          const full = getAllLocalMaterials().find((x) => x.id === id) || (C.getHistory().find((h) => h.article && h.article.id === id) || {}).article;
          if (full) { if (full.isFullBook) openFullBookChapters(full); else window.GoldReader.open(full); }
        });
      });
      return;
    }

    const essays = C.getBuiltInEssays();
    if (mode === 'index') {
      grid.className = 'index-stack';
      window.GoldAcademic.ACADEMIC_DISCIPLINES.forEach((disc) => {
        const secEssays = essays.filter((e) => e.pillar === disc.id);
        const eCnt = secEssays.length;
        const bCnt = window.GoldAcademic.CURATED_FULL_BOOKS.filter((b) => b.pillar === disc.id).length;
        const doneCnt = secEssays.filter((e) => (C.getPrefs().readIds || []).includes(e.id)).length;
        const secPct = eCnt ? Math.round((doneCnt / eCnt) * 100) : 0;
        const row = document.createElement('button'); row.type = 'button'; row.className = 'index-row';
        row.innerHTML = `
          <div class="idx-ico" style="background:${disc.color}20; color:${disc.color};">${window.GoldIcons ? window.GoldIcons.forDiscipline(disc.id, 19) : disc.icon}</div>
          <div class="idx-main"><strong>${escapeHtml(disc.title)}</strong><span>${escapeHtml(disc.desc)}</span></div>
          <div class="idx-right"><span class="pill ${secPct >= 80 ? 'open' : ''}">${secPct}%</span><span class="muted-sm">${bCnt} كتب • ${eCnt} دراسة</span></div>`;
        row.addEventListener('click', () => openSection(disc));
        grid.appendChild(row);
      });
      return;
    }

    grid.className = 'sections-grid';
    window.GoldAcademic.ACADEMIC_DISCIPLINES.forEach((disc) => {
      const secEssays = essays.filter((e) => e.pillar === disc.id);
      const eCnt = secEssays.length;
      const bCnt = window.GoldAcademic.CURATED_FULL_BOOKS.filter((b) => b.pillar === disc.id).length;
      const doneCnt = secEssays.filter((e) => (C.getPrefs().readIds || []).includes(e.id)).length;
      const secPct = eCnt ? Math.round((doneCnt / eCnt) * 100) : 0;
      const tile = document.createElement('button'); tile.type = 'button'; tile.className = 'sec-tile';
      tile.innerHTML = `
        <div class="sec-top-bar" style="background:${disc.color};"></div>
        <div>
          <div class="sec-ico" style="background:${disc.color}1E; color:${disc.color};">${window.GoldIcons ? window.GoldIcons.forDiscipline(disc.id, 21) : disc.icon}</div>
          <h3>${escapeHtml(disc.title)}</h3>
          <p>${escapeHtml(disc.desc)}</p>
        </div>
        <div>
          <div class="sec-foot">
            <span>${bCnt}+ كتب كاملة</span>
            <span class="tnum">${eCnt} دراسة (${secPct}%) ←</span>
          </div>
          <div class="sec-prog-track"><div class="sec-prog-fill" style="width:${secPct}%; background:${disc.color};"></div></div>
        </div>`;
      tile.addEventListener('click', () => openSection(disc));
      grid.appendChild(tile);
    });
  }

  function openSection(disc) {
    activeDisc = disc;
    secBooksPage = 1; secBooksLive = []; secBooksLoadedFor = '';
    secPapersPage = 1; secPapersLive = []; secPapersLoadedFor = '';

    document.getElementById('secDetailTitle').textContent = `${disc.icon} ${disc.title}`;
    document.getElementById('secDetailDesc').textContent = disc.desc;
    document.getElementById('secDetailBanner').style.borderRightColor = disc.color;

    document.getElementById('sectionsHomeView').classList.remove('active');
    document.getElementById('sectionDetailView').classList.add('active');
    window.scrollTo({ top: 0, behavior: 'auto' });

    // فتح تبويب الكتب تلقائياً وجلب الكتب الحية فوراً!
    switchSectionTab('books');
    renderSectionTerms(disc);
  }

  function switchSectionTab(stab) {
    document.querySelectorAll('#secDetailTabs .seg-tab').forEach((b) => b.classList.toggle('active', b.dataset.stab === stab));
    document.querySelectorAll('#sectionDetailView > .sub-view').forEach((v) => v.classList.remove('active'));
    document.getElementById(`stab-${stab}`).classList.add('active');
    if (stab === 'books' && activeDisc && secBooksLoadedFor !== activeDisc.id) loadMoreSectionBooks(true);
    if (stab === 'papers' && activeDisc && secPapersLoadedFor !== activeDisc.id) loadMoreSectionPapers(true);
  }

  async function openFullBookChapters(book) {
    const modal = document.getElementById('bookChaptersModal');
    const st = document.getElementById('bkChapStatus');
    const listEl = document.getElementById('bkChapList');
    document.getElementById('bkChapTitle').textContent = book.title;
    document.getElementById('bkChapMeta').textContent = `${book.author || ''} • ${book.pages || ''}`;
    listEl.innerHTML = '';
    modal.classList.remove('hidden');

    try {
      let chapters = [];
      if (Array.isArray(book.savedChapters) && book.savedChapters.length) {
        chapters = book.savedChapters;
        st.textContent = `✓ كتاب محفوظ أوفلاين بالكامل (${chapters.length} فصلاً — يعمل بدون إنترنت):`;
      } else if (book.kind === 'gutenberg') {
        st.textContent = '⏳ جاري تنزيل النص الكامل للكتاب من Project Gutenberg وتقسيمه إلى فصول...';
        chapters = await window.GoldAcademic.loadGutenbergFullChapters(book.gutenId, book.title);
        st.textContent = `📖 تم تحميل الكتاب الكامل (${chapters.length} فصلاً كاملاً — اختر فصلاً للقراءة أو الترجمة):`;
      } else if (book.kind === 'wikibook') {
        st.textContent = '⏳ جاري جلب فصول الكتاب المفتوح من Wikibooks...';
        chapters = await window.GoldAcademic.loadWikibookChapters(book);
        st.textContent = `📖 ${chapters.length} فصلاً مفتوحاً — اختر فصلاً للقراءة الكاملة:`;
      }

      if (!chapters.length) { st.textContent = 'لم تُعثر فصول لهذا الكتاب.'; return; }

      async function openChapterByIndex(cIdx) {
        const ch = chapters[cIdx];
        if (!ch) return;
        C.showToast(`جاري فتح ${ch.title.slice(0, 32)}...`);
        let body = ch.body || '';
        if (!body && book.kind === 'wikibook') body = await window.GoldAcademic.loadWikibookChapterBody(ch);
        modal.classList.add('hidden');
        const art = {
          id: `${book.id}-ch-${ch.num}`,
          pillar: book.pillar || 'accounting',
          category: book.title.slice(0, 40),
          title: `${book.title} — ${ch.title}`,
          author: book.author || '',
          year: book.year || '',
          source: book.sourceLabel || 'كتاب كامل',
          lang: /[\u0600-\u06FF]/.test(body.slice(0, 400)) ? 'ar' : 'en',
          url: book.url || '',
          body
        };
        window.GoldReader.open(art, { chapters, idx: cIdx, onSelectChapter: openChapterByIndex });
      }

      chapters.forEach((ch, cIdx) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'mt-card';
        b.style.cssText = 'text-align:right; cursor:pointer; font-family:inherit; width:100%; display:flex; justify-content:space-between; align-items:center; gap:8px;';
        b.innerHTML = `<strong style="font-size:0.86rem;">${escapeHtml(ch.title)}</strong><span class="pill open">اقرأ ←</span>`;
        b.addEventListener('click', async () => {
          b.disabled = true;
          try { await openChapterByIndex(cIdx); }
          catch (err) { C.showToast(err.message || 'تعذر فتح الفصل.'); }
          finally { b.disabled = false; }
        });
        listEl.appendChild(b);
      });
    } catch (err) {
      st.textContent = '❌ ' + (err.message || 'تعذر تحميل فصول الكتاب.');
    }
  }

  async function loadMoreSectionBooks(reset = false, forceRefresh = false) {
    if (!activeDisc) return;
    if (reset) { secBooksPage = 1; secBooksLive = []; secBooksLoadedFor = activeDisc.id; }
    const st = document.getElementById('secBooksStatus'), listEl = document.getElementById('secBooksList'), batchEl = document.getElementById('secBooksBatchSlot'), moreBtn = document.getElementById('secBooksMoreBtn');
    const curatedNow = window.GoldAcademic.CURATED_FULL_BOOKS.filter((b) => b.pillar === activeDisc.id).map((b) => ({
      ...b, isBookCard: true, isFullBook: true,
      sourceLabel: b.kind === 'wikibook' ? 'Wikibooks (فصول كاملة)' : 'Project Gutenberg (نص كامل)',
      accessBadge: `📖 كتاب كامل • ${b.pages}`, accessType: 'open_full'
    }));

    if (reset) {
      st.textContent = `جاري تحميل الكتب الكاملة الحقيقية لقسم «${activeDisc.short}»...`;
      C.renderAcademicListWithBatch({ listEl, batchSlot: batchEl, items: curatedNow, defaultPillar: activeDisc.id });
    } else {
      moreBtn.disabled = true; moreBtn.textContent = 'جاري جلب كتب كاملة إضافية...';
    }

    try {
      const live = await window.GoldAcademic.loadSectionFullBooks(activeDisc.id, secBooksPage, forceRefresh);
      secBooksLive = window.GoldAcademic.dedupeItems([...curatedNow, ...secBooksLive, ...live]);
      st.textContent = `📖 ${secBooksLive.length} كتاباً كاملاً فريداً في «${activeDisc.short}» (اضغط أي كتاب لتصفح كامل فصوله وترجمتها!)`;
      C.renderAcademicListWithBatch({ listEl, batchSlot: batchEl, items: secBooksLive, defaultPillar: activeDisc.id });
      moreBtn.classList.toggle('hidden', live.length < 3);
      secBooksPage++;
    } catch {
      st.textContent = `يعرض ${curatedNow.length} كتاباً كاملاً مضموناً (Gutenberg / Wikibooks).`;
    } finally {
      moreBtn.disabled = false; moreBtn.textContent = 'تحميل كتب كاملة إضافية (Gutenberg) ↓';
    }
  }

  async function loadMoreSectionPapers(reset = false, forceRefresh = false) {
    if (!activeDisc) return;
    if (reset) { secPapersPage = 1; secPapersLive = []; secPapersLoadedFor = activeDisc.id; }
    const st = document.getElementById('secPapersStatus'), listEl = document.getElementById('secPapersList'), batchEl = document.getElementById('secPapersBatchSlot'), moreBtn = document.getElementById('secPapersMoreBtn');
    const localEssays = C.getBuiltInEssays().filter((e) => e.pillar === activeDisc.id).map((e) => ({ ...e, _builtIn: true }));

    if (reset) {
      st.textContent = `جاري جلب الأبحاث والمقالات الطويلة لقسم «${activeDisc.short}» (≥ 800 كلمة عربية + OpenAlex المحكّم)...`;
      C.renderAcademicListWithBatch({ listEl, batchSlot: batchEl, items: localEssays, defaultPillar: activeDisc.id });
    } else {
      moreBtn.disabled = true; moreBtn.textContent = 'جاري تحميل أبحاث إضافية...';
    }

    try {
      const live = await window.GoldAcademic.loadSectionPapers(activeDisc.id, secPapersPage, forceRefresh);
      secPapersLive = window.GoldAcademic.dedupeItems([...localEssays, ...secPapersLive, ...live]);
      st.textContent = `🔬 يعرض ${secPapersLive.length} دراسة وبحثاً علمياً فريداً في «${activeDisc.short}» (صفر أخبار • صفر مقالات قصيرة)`;
      C.renderAcademicListWithBatch({ listEl, batchSlot: batchEl, items: secPapersLive, defaultPillar: activeDisc.id });
      moreBtn.classList.toggle('hidden', live.length < 4);
      secPapersPage++;
    } catch {
      st.textContent = `وضع الأوفلاين: يعرض ${localEssays.length} دراسة مرجعية عميقة.`;
    } finally {
      moreBtn.disabled = false; moreBtn.textContent = 'تحميل 25 بحثاً علمياً إضافياً في هذا القسم ↓';
    }
  }

  // تصفية صارمة للمصطلحات حسب التخصص فقط (0% تكرار بين الأقسام الثمانية!)
  function renderSectionTerms(disc) {
    const box = document.getElementById('secTermsList');
    const allowedCats = new Set(disc.glossCats || []);
    const ifrs = (disc.id === 'accounting' || disc.id === 'theory') ? (window.GOLD_IFRS_MATRIX || []) : [];
    const gloss = (window.GOLD_OFFLINE_GLOSSARY || []).filter((g) => allowedCats.has(g.cat));
    const htmlIfrs = ifrs.map((m) => `<div class="mt-card"><div class="row-between"><strong>${escapeHtml(m.name)}</strong><span class="pill" dir="ltr">${escapeHtml(m.code)} • 2026</span></div><p class="muted-sm" style="margin-top:4px;">${escapeHtml(m.rule)}</p></div>`).join('');
    const htmlGloss = gloss.map((g) => `<div class="mt-card"><div class="row-between"><strong>${escapeHtml(g.ar)}</strong><span class="muted-sm" dir="ltr">${escapeHtml(g.en)}</span></div><p class="muted-sm" style="margin-top:3px;">${escapeHtml(g.def)}</p></div>`).join('');
    box.innerHTML = (htmlIfrs + htmlGloss) || '<div class="empty-box">لا توجد مصطلحات مسجلة لهذا القسم.</div>';
  }



  function init(ctx) {
    C = ctx;
  }

  return {
    init,
    renderPinnedShelf,
    renderSectionsHome,
    openSection,
    switchSectionTab,
    openFullBookChapters,
    loadMoreSectionBooks,
    loadMoreSectionPapers,
    renderSectionTerms,
    refreshActiveSection
  };
})();
