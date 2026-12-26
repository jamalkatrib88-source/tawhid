(() => {
  'use strict';

  const PREFS_KEY = 'mizan_v84_prefs';
  const LEGACY_PREFS = ['mizan_v83_prefs', 'mizan_v82_prefs', 'mizan_v81_prefs', 'mizan_v80_prefs', 'mizan_v79_prefs', 'mizan_v78_prefs', 'mizan_v77_prefs', 'mizan_v76_prefs', 'mizan_v75_prefs', 'mizan_v74_prefs', 'mizan_v73_prefs', 'mizan_v72_prefs', 'mizan_v71_prefs', 'mizan_v70_prefs', 'mizan_v69_prefs', 'mizan_v68_prefs', 'mizan_v67_prefs', 'mizan_v66_prefs', 'mizan_v65_prefs', 'mizan_v64_prefs', 'mizan_v63_prefs', 'mizan_v60_prefs', 'mizan_v53_prefs', 'mizan_v52_prefs', 'mizan_v50_prefs', 'mizan_v45_prefs', 'mizan_golden_v1000_prefs'];

  const {
    STORES, put, getAll, del, migrateFromOlderVersions, normalizeArabic, escapeHtml,
    cleanImportedText, findDuplicate, estimateReadTimeLabel, renderEditorialMarkdown,
    downloadFile, buildAnkiCsvExport, smartClip, formatArabicDuration, wrapBiDiHtml
  } = window.GoldCore;
  const PinLock = window.GoldCore.PinLock || { isEnabled: () => false, setPin: async () => {}, disable: () => {}, verify: async () => false };
  const CryptoBox = window.GoldCore.CryptoBox || null;

  const defaultPrefs = {
    theme: '', font: 'font-naskh', fontSize: 18, lineHeight: 1.95,
    selectedIcon: 'icon-01.png', autoSlowNumbers: true,
    cloudEmail: 'jamalkatrib88@gmail.com', cloudUrl: '', lastCloudSync: '',
    readIds: [], favoriteIds: [], personalNotes: {}, scrollPositions: {}, progressMap: {}, sm2DueMap: {}, lastAudioWords: {},
    readingSeconds: 0, listeningSeconds: 0,
    pinnedShortcuts: ['search', 'gloss', 'sm2', 'sync'],
    searchHistory: [],
    homeViewMode: 'grid',
    uiMode: 'advanced',
    uiDensity: 'comfortable'
  };

  function loadPrefs() {
    try {
      let raw = localStorage.getItem(PREFS_KEY);
      if (!raw) {
        for (const k of LEGACY_PREFS) {
          const leg = localStorage.getItem(k);
          if (leg) { raw = leg; break; }
        }
      }
      const p = raw ? JSON.parse(raw) : {};
      const validThemes = new Set(THEMES_20.map((t) => t.id));
      const safeTheme = validThemes.has(p.theme) ? p.theme : '';
      const merged = { ...defaultPrefs, ...p, theme: safeTheme };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(merged));
        if (localStorage.getItem(PREFS_KEY)) {
          ['mizan_golden_prefs_v1', 'mizan_golden_v2_prefs', 'mizan_golden_v3_prefs', 'mizan_golden_v1000_prefs', 'mizan_v45_prefs', 'mizan_v50_prefs', 'mizan_v52_prefs', 'mizan_v53_prefs', 'mizan_v60_prefs', 'mizan_v63_prefs', 'mizan_v64_prefs', 'mizan_v65_prefs', 'mizan_v66_prefs', 'mizan_v67_prefs', 'mizan_v68_prefs', 'mizan_v69_prefs', 'mizan_v70_prefs', 'mizan_v71_prefs'].forEach((oldK) => {
            try { localStorage.removeItem(oldK); } catch {}
          });
        }
      } catch {}
      return merged;
    } catch { return { ...defaultPrefs }; }
  }

  let prefs = loadPrefs();
  let savedArticles = [], readHistory = [], bookmarksList = [], excerptsList = [];
  let libFilterMode = 'all', libSortMode = 'recent', toastUndoHandler = null, isSyncInFlight = false, palActiveIdx = -1, palActionRefs = [];

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch (err) {
      if (err && (err.name === 'QuotaExceededError' || err.code === 22)) {
        try {
          prefs.scrollPositions = {};
          prefs.lastAudioWords = {};
          localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
        } catch {}
      }
      if (window.GoldHealth) window.GoldHealth.recordError('savePrefs', err && err.message ? err.message : 'QuotaExceeded');
    }
  }

  function showToast(msg, kind = 'info', undoFn = null) {
    const t = document.getElementById('toast');
    const clean = String(msg || '').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim();
    document.getElementById('toastMsg').textContent = clean.length > 132 ? clean.slice(0, 129) + '...' : clean;
    t.classList.remove('toast-ok', 'toast-err', 'toast-warn', 'toast-info');
    const cls = kind === 'success' ? 'toast-ok' : (kind === 'error' ? 'toast-err' : (kind === 'warning' ? 'toast-warn' : 'toast-info'));
    t.classList.add(cls);
    toastUndoHandler = typeof undoFn === 'function' ? undoFn : null;
    const uBtn = document.getElementById('toastUndoBtn');
    if (uBtn) uBtn.classList.toggle('hidden', !toastUndoHandler);
    t.classList.remove('hidden');
    if (window.GoldExperience) {
      if (kind === 'success') { window.GoldExperience.playSound('success'); window.GoldExperience.vibrate('tap'); }
      else if (kind === 'error') { window.GoldExperience.playSound('error'); window.GoldExperience.vibrate('alert'); }
      else if (kind === 'warning') { window.GoldExperience.vibrate('alert'); }
    }
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { t.classList.add('hidden'); toastUndoHandler = null; }, toastUndoHandler ? 5200 : (kind === 'error' ? 3800 : 2500));
  }

  function openCustomDialog({ title, message = '', inputs = [], okLabel = 'تأكيد ✓', danger = false }) {
    return new Promise((resolve) => {
      const modal = document.getElementById('appDialogModal');
      const wrap = document.getElementById('dlgInputsWrap');
      const inp1 = document.getElementById('dlgInput1');
      const inp2 = document.getElementById('dlgInput2');
      const inp3 = document.getElementById('dlgInput3');
      const okBtn = document.getElementById('dlgOkBtn');
      const cancelBtn = document.getElementById('dlgCancelBtn');

      document.getElementById('dlgTitle').textContent = title || '';
      document.getElementById('dlgMessage').textContent = message || '';
      document.getElementById('dlgMessage').classList.toggle('hidden', !message);
      okBtn.textContent = okLabel;
      okBtn.style.background = danger ? 'var(--danger)' : '';
      okBtn.style.color = danger ? '#FFFFFF' : '';

      if (inputs.length) {
        wrap.classList.remove('hidden');
        inp1.type = inputs[0].type || 'text';
        inp1.placeholder = inputs[0].placeholder || '';
        inp1.value = inputs[0].value || '';
        if (inputs[1]) {
          inp2.classList.remove('hidden');
          inp2.type = inputs[1].type || 'text';
          inp2.placeholder = inputs[1].placeholder || '';
          inp2.value = inputs[1].value || '';
        } else {
          inp2.classList.add('hidden');
          inp2.value = '';
        }
        if (inp3 && inputs[2]) {
          inp3.classList.remove('hidden');
          inp3.type = inputs[2].type || 'text';
          inp3.placeholder = inputs[2].placeholder || '';
          inp3.value = inputs[2].value || '';
        } else if (inp3) {
          inp3.classList.add('hidden');
          inp3.value = '';
        }
      } else {
        wrap.classList.add('hidden');
      }

      modal.classList.remove('hidden');
      if (inputs.length) setTimeout(() => inp1.focus(), 40);

      function finish(val) {
        modal.classList.add('hidden');
        okBtn.onclick = null;
        cancelBtn.onclick = null;
        inp1.onkeydown = null;
        resolve(val);
      }
      okBtn.onclick = () => {
        if (!inputs.length) { finish(true); return; }
        finish(inputs.length === 1 ? inp1.value.trim() : (inputs.length === 2 ? [inp1.value.trim(), inp2.value.trim()] : [inp1.value.trim(), inp2.value.trim(), inp3 ? inp3.value.trim() : '']));
      };
      cancelBtn.onclick = () => finish(null);
      inp1.onkeydown = (e) => { if (e.key === 'Enter' && inputs.length === 1) okBtn.click(); };
    });
  }

  function renderSkeletons(container, count = 3) {
    container.innerHTML = Array.from({ length: count }, () => '<div class="skel-card"><div class="skel-line w-40"></div><div class="skel-line h-lg w-80"></div><div class="skel-line w-100"></div><div class="skel-line w-60"></div></div>').join('');
  }

  function mergeRestoredPrefs(remotePrefs) {
    if (!remotePrefs || typeof remotePrefs !== 'object') return;
    if (remotePrefs.personalNotes && typeof remotePrefs.personalNotes === 'object') {
      prefs.personalNotes = { ...(prefs.personalNotes || {}), ...remotePrefs.personalNotes };
    }
    if (Array.isArray(remotePrefs.readIds)) {
      prefs.readIds = Array.from(new Set([...(prefs.readIds || []), ...remotePrefs.readIds]));
    }
    if (remotePrefs.progressMap && typeof remotePrefs.progressMap === 'object') {
      prefs.progressMap = prefs.progressMap || {};
      for (const [k, v] of Object.entries(remotePrefs.progressMap)) {
        prefs.progressMap[k] = Math.max(Number(prefs.progressMap[k]) || 0, Number(v) || 0);
      }
    }
    if (remotePrefs.sm2DueMap && typeof remotePrefs.sm2DueMap === 'object') {
      prefs.sm2DueMap = { ...(prefs.sm2DueMap || {}), ...remotePrefs.sm2DueMap };
    }
    if (remotePrefs.scrollPositions && typeof remotePrefs.scrollPositions === 'object') {
      prefs.scrollPositions = { ...(prefs.scrollPositions || {}), ...remotePrefs.scrollPositions };
    }
    prefs.readingSeconds = Math.max(Number(prefs.readingSeconds) || 0, Number(remotePrefs.readingSeconds) || 0);
    prefs.listeningSeconds = Math.max(Number(prefs.listeningSeconds) || 0, Number(remotePrefs.listeningSeconds) || 0);
    savePrefs();
  }

  function getBuiltInEssays() { return window.GOLD_FLAGSHIP_ESSAYS || []; }
  function getBuiltInBooks() { return window.GOLD_BOOK_SUMMARIES || []; }
  function getAllLocalMaterials() {
    const map = new Map();
    [...savedArticles, ...getBuiltInEssays(), ...getBuiltInBooks()].forEach((a) => {
      if (a && a.id && !map.has(a.id)) map.set(a.id, a);
    });
    return Array.from(map.values());
  }

  const TAB_ORDER = ['sections', 'library', 'search', 'settings'];
  let lastTabIdx = 0;
  function switchLibrarySubTab(subId) {
    const dailyBtn = document.getElementById('dailySessionBtn');
    if (dailyBtn) dailyBtn.addEventListener('click', () => {
      const due = excerptsList.filter((ex) => !(prefs.sm2DueMap && prefs.sm2DueMap[ex.id]) || prefs.sm2DueMap[ex.id] <= Date.now());
      if (due.length) {
        executeNaturalCommand({ action: 'open_sm2', title: `جلسة المعرفة اليومية: ${due.length} بطاقة مستحقة (FSRS)` });
        return;
      }
      const pool = [...savedArticles, ...getBuiltInEssays()];
      const pMap = prefs.progressMap || {};
      const nextArt = pool.find((a) => (Number(pMap[a.id]) || 0) > 0 && (Number(pMap[a.id]) || 0) < 90) || pool[0];
      if (nextArt) { window.GoldReader.open(nextArt); showToast('جلسة المعرفة اليومية: استكمال القراءة ✓', 'success'); }
    });
    document.querySelectorAll('#libSubTabs .seg-tab').forEach((b) => b.classList.toggle('active', b.dataset.lsub === subId));
    document.querySelectorAll('#tab-library > .sub-view').forEach((v) => v.classList.toggle('active', v.id === `lib-sub-${subId}`));
  }

  function switchTab(tabId, forcedDir = null) {
    const nextIdx = Math.max(0, TAB_ORDER.indexOf(tabId));
    const dir = forcedDir || (nextIdx >= lastTabIdx ? 'right' : 'left');
    lastTabIdx = nextIdx;
    document.querySelectorAll('.tab-page').forEach((p) => { p.classList.remove('active', 'anim-right', 'anim-left'); });
    const el = document.getElementById(`tab-${tabId}`);
    if (el) { el.classList.add('active', dir === 'right' ? 'anim-right' : 'anim-left'); }
    document.querySelectorAll('.dock-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
    if (window.GoldExperience) {
      window.GoldExperience.playSound('transition');
      window.GoldExperience.vibrate('tap');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  async function downloadFullBookForOffline(book, onProg = () => {}) {
    let chapters = [];
    if (book.savedChapters && book.savedChapters.length) {
      chapters = book.savedChapters;
    } else if (book.kind === 'gutenberg') {
      onProg('تنزيل النص الكامل...');
      chapters = await window.GoldAcademic.loadGutenbergFullChapters(book.gutenId, book.title);
    } else if (book.kind === 'wikibook') {
      onProg('جلب الفصول...');
      const list = await window.GoldAcademic.loadWikibookChapters(book);
      const pulled = [];
      for (const ch of list.slice(0, 12)) {
        try { const b = await window.GoldAcademic.loadWikibookChapterBody(ch); pulled.push({ ...ch, body: b }); } catch {}
      }
      chapters = pulled;
    }
    if (!chapters.length) throw new Error('تعذر تنزيل فصول الكتاب أوفلاين.');
    return {
      ...book,
      isFullBook: true,
      savedChapters: chapters,
      body: chapters[0].body || '',
      pages: `${chapters.length} فصلاً محفوظاً أوفلاين`
    };
  }

  function renderAcademicListWithBatch({ listEl, batchSlot, items, defaultPillar }) {
    listEl.innerHTML = '';
    batchSlot.innerHTML = '';
    if (!items.length) {
      listEl.innerHTML = '<div class="empty-box">لا توجد نتائج حالياً.</div>';
      return;
    }

    const selected = new Set();
    let running = false, cancelled = false, multiSelectOn = false;
    const rowRefs = [];

    const topBar = document.createElement('div');
    topBar.style.cssText = 'display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;';
    topBar.innerHTML = `<span class="muted-sm" style="font-weight:700;">الإجمالي: ${items.length}</span><button type="button" class="btn-secondary btn-xs toggle-multi-btn">📦 تحديد متعدد للتنزيل</button>`;
    batchSlot.appendChild(topBar);

    const bar = document.createElement('div');
    bar.className = 'batch-bar hidden';
    bar.innerHTML = `
      <div class="row-between" style="margin-bottom:7px;">
        <strong style="font-size:0.82rem; color:var(--accent-ink);">📦 التنزيل الجماعي أوفلاين</strong>
        <span class="pill b-cnt">محدد: 0 / ${items.length}</span>
      </div>
      <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:7px;">
        <button type="button" class="btn-secondary btn-xs b-all">تحديد الكل</button>
        <button type="button" class="btn-secondary btn-xs b-10">تحديد 10</button>
        <button type="button" class="btn-secondary btn-xs b-clr">إلغاء</button>
      </div>
      <div class="search-row">
        <button type="button" class="btn-gold full-w btn-xs b-go" disabled>⬇️ تنزيل المحدد أوفلاين (0)</button>
        <button type="button" class="btn-secondary btn-xs b-stop hidden" style="color:var(--danger);">■ إيقاف</button>
      </div>
      <div class="b-prog-wrap hidden">
        <div class="prog-track"><div class="prog-fill b-fill"></div></div>
        <div class="muted-sm b-txt" style="font-weight:700;"></div>
      </div>`;
    batchSlot.appendChild(bar);

    const toggleMultiBtn = topBar.querySelector('.toggle-multi-btn');
    const cntEl = bar.querySelector('.b-cnt'), goBtn = bar.querySelector('.b-go'), stopBtn = bar.querySelector('.b-stop');
    const progWrap = bar.querySelector('.b-prog-wrap'), fillEl = bar.querySelector('.b-fill'), txtEl = bar.querySelector('.b-txt');

    toggleMultiBtn.addEventListener('click', () => {
      multiSelectOn = !multiSelectOn;
      bar.classList.toggle('hidden', !multiSelectOn);
      toggleMultiBtn.textContent = multiSelectOn ? '✕ إغلاق التحديد' : '📦 تحديد متعدد للتنزيل';
      rowRefs.forEach((r) => { if (r.chkWrap) r.chkWrap.classList.toggle('hidden', !multiSelectOn); });
    });

    const updateBar = () => {
      cntEl.textContent = `محدد: ${selected.size} / ${items.length}`;
      goBtn.textContent = running ? 'جاري التنزيل...' : `⬇️ تنزيل المحدد أوفلاين (${selected.size})`;
      goBtn.disabled = running || selected.size === 0;
    };
    const pickN = (n) => {
      if (running) return;
      let added = 0;
      for (const r of rowRefs) {
        if (added >= n) break;
        if (!r.isLocal() && !selected.has(r.idx)) { selected.add(r.idx); if (r.chk) r.chk.checked = true; r.card.style.borderColor = 'var(--accent)'; added++; }
      }
      updateBar();
    };
    bar.querySelector('.b-all').addEventListener('click', () => pickN(9999));
    bar.querySelector('.b-10').addEventListener('click', () => pickN(10));
    bar.querySelector('.b-clr').addEventListener('click', () => { if (running) return; selected.clear(); rowRefs.forEach((r) => { if (r.chk) r.chk.checked = false; r.card.style.borderColor = ''; }); updateBar(); });
    stopBtn.addEventListener('click', () => { cancelled = true; });

    goBtn.addEventListener('click', async () => {
      const q = Array.from(selected).sort((a, b) => a - b);
      if (!q.length || running) return;
      running = true; cancelled = false;
      stopBtn.classList.remove('hidden'); progWrap.classList.remove('hidden'); updateBar();
      let done = 0, ok = 0, cursor = 0; const total = q.length;

      async function worker() {
        while (cursor < q.length && !cancelled) {
          const r = rowRefs[q[cursor++]]; if (!r) continue;
          r.saveBtn.disabled = true; r.saveBtn.textContent = 'جاري التنزيل...';
          try {
            const full = r.item.isFullBook
              ? await downloadFullBookForOffline({ ...r.item, pillar: r.item.pillar || defaultPillar }, (m) => { r.saveBtn.textContent = m; })
              : await window.GoldAcademic.resolveFullItem({ ...r.item, pillar: r.item.pillar || defaultPillar });
            await put(STORES.SAVED, full);
            if (!savedArticles.some((a) => a.id === full.id)) savedArticles.unshift(full);
            r.saveBtn.textContent = 'محفوظ ✓'; if (r.chk) { r.chk.checked = false; r.chk.disabled = true; }
            r.card.style.borderColor = 'var(--green)'; selected.delete(r.idx); ok++;
          } catch { r.saveBtn.textContent = 'حفظ ↓'; r.saveBtn.disabled = false; }
          done++;
          const pct = Math.round((done / total) * 100);
          fillEl.style.width = `${pct}%`;
          txtEl.textContent = `معالجة ${done} من ${total} (${pct}%) • حُفظ ${ok} أوفلاين`;
        }
      }
      await Promise.all(Array.from({ length: Math.min(2, total) }, () => worker()));
      running = false; stopBtn.classList.add('hidden');
      await reloadVault(); updateBar();
      showToast(`تم تنزيل وحفظ ${ok} مرجعاً أوفلاين ✓`);
    });

    items.forEach((it, idx) => {
      const isBuiltIn = Boolean(it._builtIn);
      const isLocalFn = () => isBuiltIn || savedArticles.some((a) => a.id === it.id);
      const local = isLocalFn();
      const card = document.createElement('div'); card.className = 'item-card';
      const isEn = it.lang === 'en';
      const pillCls = it.accessType === 'open_full' || isBuiltIn ? 'open' : '';

      card.innerHTML = `
        <div class="item-head">
          ${isBuiltIn ? `<div class="item-num">${idx + 1}</div>` : `<div class="i-chk-wrap hidden" style="padding-top:3px;"><input type="checkbox" class="i-chk" ${local ? 'disabled' : ''} style="width:19px; height:19px; accent-color:var(--accent);" /></div>`}
          <div class="item-info" style="${isEn ? 'direction:ltr; text-align:left;' : ''}">
            <div class="item-badges">
              <span class="pill ${pillCls}">${escapeHtml(isBuiltIn ? '✓ محلي أوفلاين' : (it._fromCache ? '⚡ كاش محلي' : (it.accessBadge || '🌐 جلب حي')))}</span>
              <span class="muted-sm">${escapeHtml(it.sourceLabel || it.source || '')}${it.year ? ` • ${it.year}` : ''}${it.retrievedAt && !isBuiltIn ? ` • جُلب ${it.retrievedAt}` : ''}</span>
            </div>
            <h4>${it.isFullBook ? '📖 ' : ''}${escapeHtml(it.title)}</h4>
            <p>${wrapBiDiHtml(escapeHtml(smartClip(it.subtitle || '', 150)))}</p>
          </div>
        </div>
        <div class="item-foot">
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn-secondary btn-xs i-save" ${local ? 'disabled' : ''}>${local ? 'محفوظ ✓' : 'حفظ أوفلاين ↓'}</button>
            ${!it.isFullBook ? '<button type="button" class="btn-secondary btn-xs i-queue" title="إضافة لقائمة الاستماع">🎧</button>' : ''}
          </div>
          <button type="button" class="btn-gold btn-xs i-open">${it.isFullBook ? 'تصفح الفصول 📖' : 'قراءة ←'}</button>
        </div>`;

      const chkWrap = card.querySelector('.i-chk-wrap');
      const chk = card.querySelector('.i-chk');
      const saveBtn = card.querySelector('.i-save');
      if (chk) {
        chk.addEventListener('change', () => {
          if (chk.checked) { selected.add(idx); card.style.borderColor = 'var(--accent)'; }
          else { selected.delete(idx); card.style.borderColor = ''; }
          updateBar();
        });
      }

      const openItem = async () => {
        if (it.isFullBook) { openFullBookChapters(it); return; }
        if (it.body && it.body.length >= 260) { window.GoldReader.open(it); return; }
        showToast('جاري سحب النص الكامل...');
        try { window.GoldReader.open(await window.GoldAcademic.resolveFullItem(it)); }
        catch (err) { showToast(err.message); }
      };
      card.querySelector('.item-head').addEventListener('click', (e) => { if (!e.target.closest('input')) openItem(); });
      card.querySelector('.i-open').addEventListener('click', openItem);
      const qBtn = card.querySelector('.i-queue');
      if (qBtn) qBtn.addEventListener('click', () => { const c = window.GoldAudio.addToPodcastQueue(it); renderLibraryVault(); showToast(`أُضيف لقائمة الاستماع (${c}) 🎧`); });
      saveBtn.addEventListener('click', async () => {
        saveBtn.disabled = true; saveBtn.textContent = 'جاري التنزيل...';
        try {
          const full = it.isFullBook
            ? await downloadFullBookForOffline({ ...it, pillar: it.pillar || defaultPillar }, (m) => { saveBtn.textContent = m; })
            : await window.GoldAcademic.resolveFullItem({ ...it, pillar: it.pillar || defaultPillar });
          await saveOffline(full, true);
          saveBtn.textContent = 'محفوظ ✓'; if (chk) { chk.checked = false; chk.disabled = true; }
          card.style.borderColor = 'var(--green)'; selected.delete(idx); updateBar();
          showToast(it.isFullBook ? 'تم حفظ كامل فصول الكتاب أوفلاين ✓' : 'تم الحفظ أوفلاين ✓');
        } catch (err) { saveBtn.textContent = 'حفظ أوفلاين ↓'; saveBtn.disabled = false; showToast(err.message); }
      });

      rowRefs.push({ idx, item: it, card, chkWrap, chk, saveBtn, isLocal: isLocalFn });
      listEl.appendChild(card);
    });
  }


  function executeNaturalCommand(cmd) {
    if (!cmd) return;
    document.getElementById('offlineSearchModal').classList.add('hidden');
    if (cmd.action === 'open_glossary') {
      switchTab('search');
      document.querySelectorAll('#searchModeTabs .seg-tab').forEach((x) => x.classList.toggle('active', x.dataset.smode === 'glossary'));
      document.querySelectorAll('#tab-search > .sub-view').forEach((v) => v.classList.remove('active'));
      const gv = document.getElementById('smode-glossary');
      if (gv) gv.classList.add('active');
      renderUnifiedGlossary();
      showToast(cmd.title || 'تم فتح المعجم الموحد ✓', 'info');
    } else if (cmd.action === 'toggle_night') {
      prefs.theme = (prefs.theme === 't-navy' ? '' : 't-navy');
      savePrefs(); applyLook();
      showToast(prefs.theme === 't-navy' ? 'تم تفعيل الوضع الليلي 🌙' : 'تم تفعيل الوضع النهاري ☀️', 'info');
    } else if (cmd.action === 'smart_sync') {
      runSmartTwoWaySync();
    } else if (cmd.action === 'open_backup') {
      switchTab('settings');
      document.querySelectorAll('#settingsTabs .seg-tab').forEach((x) => x.classList.toggle('active', x.dataset.set === 'system'));
      document.querySelectorAll('#tab-settings > .sub-view').forEach((v) => v.classList.remove('active'));
      document.getElementById('set-system').classList.add('active');
    } else if (cmd.action === 'open_sm2') {
      switchTab('library');
      switchLibrarySubTab('refs');
      const sm2Box = document.getElementById('libSm2Stage');
      if (sm2Box && sm2Box.closest('details')) {
        sm2Box.closest('details').open = true;
        sm2Box.closest('details').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else if (cmd.action === 'open_compare') {
      switchTab('library');
      switchLibrarySubTab('refs');
      const det = document.getElementById('libCompareDetails');
      if (det) { det.open = true; det.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      showToast('أداة مقارنة المرجعين جاهزة', 'info');
    } else if (cmd.action === 'open_import') {
      document.getElementById('importModal').classList.remove('hidden');
    } else if (cmd.action === 'run_audit') {
      switchTab('settings');
      document.querySelectorAll('#settingsTabs .seg-tab').forEach((x) => x.classList.toggle('active', x.dataset.set === 'system'));
      document.querySelectorAll('#tab-settings > .sub-view').forEach((v) => v.classList.remove('active'));
      document.getElementById('set-system').classList.add('active');
      runSystemSelfAudit();
    }
  }

  function runShortcutById(scId) {
    if (scId === 'search') {
      document.getElementById('offlineSearchModal').classList.remove('hidden');
      const inp = document.getElementById('offlineSearchInp');
      inp.focus(); runInstantOfflineSearch(inp.value);
    } else if (scId === 'gloss' || scId === 'calc') {
      executeNaturalCommand({ action: 'open_glossary', title: 'المعجم الموحد للمصطلحات والمعايير' });
    } else if (scId === 'sm2') {
      executeNaturalCommand({ action: 'open_sm2', title: 'المراجعة المتباعدة SM-2' });
    } else if (scId === 'sync') {
      runSmartTwoWaySync();
    } else if (scId === 'import') {
      document.getElementById('importModal').classList.remove('hidden');
    } else if (scId === 'night') {
      executeNaturalCommand({ action: 'toggle_night' });
    }
  }

  function renderPersonalShortcuts() {
    const bar = document.getElementById('personalShortcutsBar');
    const cfgBox = document.getElementById('shortcutTogglesBox');
    const pinned = Array.from(new Set((Array.isArray(prefs.pinnedShortcuts) && prefs.pinnedShortcuts.length ? prefs.pinnedShortcuts : ['search', 'gloss', 'sm2', 'sync']).map((x) => (x === 'calc' ? 'gloss' : x))));
    if (bar) {
      bar.innerHTML = '';
      window.GoldIntel.SHORTCUT_CATALOG.filter((s) => pinned.includes(s.id)).forEach((sc) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'sc-btn';
        b.innerHTML = `${window.GoldIcons ? window.GoldIcons.svg(sc.ico, 15) : ''}<span>${escapeHtml(sc.label)}</span>`;
        b.addEventListener('click', () => runShortcutById(sc.id));
        bar.appendChild(b);
      });
    }
    if (cfgBox) {
      cfgBox.innerHTML = '';
      window.GoldIntel.SHORTCUT_CATALOG.forEach((sc) => {
        const on = pinned.includes(sc.id);
        const lbl = document.createElement('label'); lbl.className = 'chk-row'; lbl.style.marginBottom = '0';
        lbl.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px;">${window.GoldIcons ? window.GoldIcons.svg(sc.ico, 15) : ''}${escapeHtml(sc.label)}</span><input type="checkbox" ${on ? 'checked' : ''} />`;
        lbl.querySelector('input').addEventListener('change', (e) => {
          const cur = new Set(Array.isArray(prefs.pinnedShortcuts) ? prefs.pinnedShortcuts : ['search', 'gloss', 'sm2', 'sync']);
          if (e.target.checked) cur.add(sc.id); else cur.delete(sc.id);
          prefs.pinnedShortcuts = Array.from(cur);
          savePrefs();
          renderPersonalShortcuts();
        });
        cfgBox.appendChild(lbl);
      });
    }
  }

  function renderVisualIntelPanel() {
    const heroSlot = document.getElementById('editorialHeroSlot');
    const syncSt = window.GoldSyncOffline ? window.GoldSyncOffline.getState() : { pendingChanges: 0 };
    if (heroSlot && window.GoldIntel && window.GoldIntel.buildEditorialBriefHtml) {
      const brief = window.GoldIntel.buildEditorialBriefHtml({
        disciplines: window.GoldAcademic.ACADEMIC_DISCIPLINES,
        essays: getBuiltInEssays(),
        prefs,
        savedCount: savedArticles.length,
        excerptsList,
        pendingSync: syncSt.pendingChanges || 0
      });
      heroSlot.innerHTML = brief.html;
      const nextBtn = document.getElementById('heroNextActionBtn');
      if (nextBtn && brief.topRec) {
        nextBtn.addEventListener('click', () => {
          if (brief.topRec.type === 'sm2') runShortcutById('sm2');
          else if (brief.topRec.article) window.GoldReader.open(brief.topRec.article);
        });
      }
    }

    const chartBox = document.getElementById('masteryAnalyticsBox');
    const recsBox = document.getElementById('smartRecsList');
    if (chartBox) {
      chartBox.innerHTML = window.GoldIntel.buildMasteryAnalyticsHtml({
        disciplines: window.GoldAcademic.ACADEMIC_DISCIPLINES,
        essays: getBuiltInEssays(),
        prefs,
        savedCount: savedArticles.length,
        excerptsCount: excerptsList.length
      });
      chartBox.querySelectorAll('[data-jump-disc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const disc = window.GoldAcademic.ACADEMIC_DISCIPLINES.find((d) => d.id === btn.dataset.jumpDisc);
          if (disc) openSection(disc);
        });
      });
    }
    if (recsBox) {
      const recs = window.GoldIntel.computeSmartRecommendations({
        disciplines: window.GoldAcademic.ACADEMIC_DISCIPLINES,
        essays: getBuiltInEssays(),
        prefs,
        excerptsList
      });
      recsBox.innerHTML = '';
      if (!recs.length) {
        recsBox.innerHTML = '<p class="muted-sm">✓ ممتاز! كل الأقسام متوازنة ولا توجد بطاقات متأخرة.</p>';
      } else {
        recs.forEach((rc) => {
          const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mt-card';
          btn.style.cssText = 'text-align:right; cursor:pointer; font-family:inherit; width:100%;';
          btn.innerHTML = `<div class="row-between" style="margin-bottom:3px;"><span class="pill">${escapeHtml(rc.badge)}</span><span style="color:var(--accent-ink); font-weight:800; font-size:0.74rem;">ابدأ ←</span></div><strong style="display:block; font-size:0.85rem;">${escapeHtml(rc.title)}</strong><span class="muted-sm">${escapeHtml(rc.sub)}</span>`;
          btn.addEventListener('click', () => {
            if (rc.type === 'sm2') runShortcutById('sm2');
            else if (rc.article) window.GoldReader.open(rc.article);
          });
          recsBox.appendChild(btn);
        });
      }
    }
  }

  function updateConnectivityBadge(st) {
    const pill = document.getElementById('connStatusPill');
    const txt = document.getElementById('connStatusTxt');
    const notice = document.getElementById('searchOfflineNotice');
    if (pill && txt) {
      pill.classList.toggle('is-offline', !st.online);
      pill.classList.toggle('has-pending', st.pendingChanges > 0);
      if (!st.online) txt.textContent = st.pendingChanges > 0 ? `أوفلاين (${st.pendingChanges})` : 'أوفلاين ✓';
      else txt.textContent = st.pendingChanges > 0 ? `تعديل (${st.pendingChanges})` : 'متصل';
    }
    if (notice) notice.classList.toggle('hidden', st.online);
  }

  async function renderVaultHistoryAndHealth() {
    const snaps = await window.GoldVault.listLocalCheckpoints();
    const cntEl = document.getElementById('snapCountLbl');
    if (cntEl) cntEl.textContent = String(snaps.length);
    const listEl = document.getElementById('backupHistoryList');
    if (listEl) {
      listEl.innerHTML = '';
      if (!snaps.length) {
        listEl.innerHTML = '<p class="muted-sm">لا توجد لقطات محلية بعد — اضغط «+ لقطة الآن» لحفظ نقطة استعادة فورية.</p>';
      } else {
        snaps.forEach((sn) => {
          const row = document.createElement('div'); row.className = 'snap-row';
          const dt = new Date(sn.ts || Date.now()).toLocaleString('ar', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
          const c = sn.counts || {};
          row.innerHTML = `<div style="min-width:0; flex:1;"><strong style="display:block; font-size:0.8rem;">${escapeHtml(sn.reason || 'لقطة محلية')}</strong><span class="muted-sm">${dt} • ${c.saved || 0} محفوظ • ${c.notes || 0} ملاحظة • ${c.excerpts || 0} اقتباس</span></div><div style="display:flex; gap:5px; flex-shrink:0;"><button type="button" class="btn-primary btn-xs sn-rest">استعادة</button><button type="button" class="btn-link sn-del" style="color:var(--danger);">✕</button></div>`;
          row.querySelector('.sn-rest').addEventListener('click', async () => {
            const ok = await openCustomDialog({
              title: 'استعادة نقطة محلية؟',
              message: `سيتم دمج واستعادة لقطة (${dt}): ${c.saved || 0} محفوظ، ${c.notes || 0} ملاحظة، ${c.excerpts || 0} اقتباس. ستُحفظ لقطة أمان لحالتك الحالية أولاً.`,
              okLabel: 'استعادة آمنة ✓'
            });
            if (!ok) return;
            await window.GoldVault.createLocalCheckpoint({ reason: 'أمان قبل الاستعادة', prefs, savedArticles, bookmarksList, excerptsList });
            const d = sn.data || {};
            if (Array.isArray(d.savedArticles)) for (const a of d.savedArticles) await put(STORES.SAVED, a);
            if (Array.isArray(d.bookmarksList)) for (const bm of d.bookmarksList) await put(STORES.BOOKMARKS, bm);
            if (Array.isArray(d.excerptsList)) for (const ex of d.excerptsList) await put(STORES.EXCERPTS, ex);
            if (d.prefs) mergeRestoredPrefs(d.prefs);
            await reloadVault();
            await renderVaultHistoryAndHealth();
            showToast('تمت الاستعادة بنجاح مع حماية بياناتك ✓', 'success');
          });
          row.querySelector('.sn-del').addEventListener('click', async () => {
            await window.GoldVault.deleteLocalCheckpoint(sn.key);
            await renderVaultHistoryAndHealth();
            showToast('تم حذف اللقطة', 'info');
          });
          listEl.appendChild(row);
        });
      }
    }

    const hBox = document.getElementById('storageHealthBox');
    if (hBox) {
      const h = await window.GoldVault.getStorageHealth();
      const rows = [
        ['الكتب والأبحاث المحفوظة', `${h.savedCount} (${h.rawPdfCount} ملف PDF خام)`],
        ['الاقتباسات والإشارات', `${h.excerptsCount} اقتباس • ${h.bookmarksCount} إشارة`],
        ['نقاط الاستعادة المحلية', `${h.checkpointsCount} / 6 لقطات`],
        ['الكاش المؤقت القابل للتنظيف', `${h.cacheCount} عنصر مؤقت`],
        ['المساحة المستخدمة محلياً', h.usageMB ? `${h.usageMB} MB${h.quotaMB ? ` / ${h.quotaMB} MB` : ''}` : 'محلي IndexedDB v12']
      ];
      const bd = window.GoldVault.getDetailedStorageBreakdown ? await window.GoldVault.getDetailedStorageBreakdown() : null;
      if (bd) {
        rows.push(['تفصيل الحجم (الأصول / النصوص / الكاش)', `${bd.rawMB} MB / ${bd.savedMB} MB / ${bd.cacheMB} MB`]);
      }
      hBox.innerHTML = rows.map(([k, v]) => `<div class="audit-row"><span>${k}</span><span class="audit-ok">${v}</span></div>`).join('');
      const rawBox = document.getElementById('storageRawFilesBox');
      if (rawBox && bd) {
        rawBox.innerHTML = '';
        if (bd.largestRaw && bd.largestRaw.length) {
          const hdr = document.createElement('div');
          hdr.className = 'muted-sm';
          hdr.style.fontWeight = '700';
          hdr.textContent = `أكبر الملفات الأصلية المحفوظة (${bd.rawCount} ملف • ${bd.rawMB} MB):`;
          rawBox.appendChild(hdr);
          bd.largestRaw.forEach((rf) => {
            const row = document.createElement('div'); row.className = 'snap-row';
            row.innerHTML = `<div style="flex:1; min-width:0;"><strong style="font-size:0.76rem; display:block;">${escapeHtml(smartClip(rf.name, 38))}</strong><span class="muted-sm">${(rf.sizeBytes / 1048576).toFixed(2)} MB${rf.fsPath ? ' • نظام الملفات' : ' • IndexedDB'}</span></div><button type="button" class="btn-link rf-free" style="color:var(--danger); font-size:0.74rem;">تحرير الأصل</button>`;
            row.querySelector('.rf-free').addEventListener('click', async () => {
              const ok = await openCustomDialog({ title: 'تحرير مساحة الملف الثنائي الأصلي؟', message: `سيُحذف ملف «${rf.name}» (${(rf.sizeBytes / 1048576).toFixed(2)} MB) مع بقاء النص المستخرج وملاحظاتك وتظليلاتك سليمة بالكامل.`, okLabel: 'تحرير المساحة', danger: true });
              if (!ok) return;
              await window.GoldVault.deleteRawBinaryKeepText(rf.id);
              await renderVaultHistoryAndHealth();
              refreshWidgetsAndPreview(false);
              showToast('تم تحرير المساحة مع الإبقاء على النص والملاحظات ✓', 'success');
            });
            rawBox.appendChild(row);
          });
        }
      }
    }
  }

  async function runSmartTwoWaySync() {
    if (isSyncInFlight) { showToast('المزامنة قيد التنفيذ حالياً...', 'info'); return; }
    const eInp = document.getElementById('cloudEmailInp'), uInp = document.getElementById('cloudUrlInp');
    if (eInp && eInp.value.trim()) prefs.cloudEmail = eInp.value.trim();
    if (uInp && uInp.value.trim()) prefs.cloudUrl = uInp.value.trim();
    savePrefs();
    const url = (prefs.cloudUrl || '').trim(), email = (prefs.cloudEmail || '').trim(), box = document.getElementById('cloudStatusBox');
    if (!url || !email) { showToast('أدخل بريد Gmail ورابط Google Apps Script أولاً من الإعدادات.', 'warning'); return; }
    if (!window.GoldSyncOffline.isOnline()) { showToast('أنت تعمل أوفلاين حالياً — التعديلات محفوظة محلياً وستُزامَن عند عودة الاتصال.', 'warning'); return; }
    if (!url.startsWith('https://script.google.com/macros/s/') || !url.endsWith('/exec')) {
      if (box) box.textContent = '⚠️ الرابط يجب أن ينتهي بـ /exec';
      showToast('رابط Apps Script يجب أن ينتهي بـ /exec', 'error'); return;
    }

    isSyncInFlight = true;
    if (box) box.textContent = '⏳ 1/3 جاري سحب نسخة السحابة لفحص التعارضات...';
    showToast('جاري المزامنة الذكية الآمنة...', 'info');
    try {
      const pulled = await window.GoldSyncOffline.postToCloud(url, { action: 'pull', email }, 1);
      const remote = (pulled && pulled.payload) ? pulled.payload : {};

      if (box) box.textContent = '⏳ 2/3 جاري الدمج الحذر وكشف التعارضات...';
      await window.GoldVault.createLocalCheckpoint({ reason: 'أمان قبل المزامنة الذكية', prefs, savedArticles, bookmarksList, excerptsList });
      const merged = window.GoldSyncOffline.mergeDatasetsSafely(
        { prefs, savedArticles, bookmarksList, excerptsList },
        remote
      );

      for (const a of merged.savedArticles) await put(STORES.SAVED, a);
      for (const bm of merged.bookmarksList) await put(STORES.BOOKMARKS, bm);
      for (const ex of merged.excerptsList) await put(STORES.EXCERPTS, ex);
      prefs = merged.prefs;
      savePrefs();
      if (remote && remote.experiencePrefs && window.GoldExperience) window.GoldExperience.savePrefs(remote.experiencePrefs);
      if (remote && remote.studioCfg && window.GoldStudio) window.GoldStudio.saveConfig(remote.studioCfg);
      if (remote && Array.isArray(remote.knowledgeTree) && window.GoldEncyclopedia) { window.GoldEncyclopedia.saveTree(remote.knowledgeTree); renderEncyclopediaTree(); }
      if (remote && remote.paraHighlights && window.GoldEncyclopedia) window.GoldEncyclopedia.restoreHighlightsBackup(remote.paraHighlights);
      renderStudioAndExperienceForms();

      const delta = window.GoldSyncOffline.computeSyncDelta
        ? window.GoldSyncOffline.computeSyncDelta({ prefs, savedArticles: merged.savedArticles, bookmarksList: merged.bookmarksList, excerptsList: merged.excerptsList })
        : { hasChanges: true, changedCount: 1, unchangedCount: 0, totalTracked: 1 };
      const remoteHasChanges = Boolean(merged.stats.addedSaved || merged.stats.addedBookmarks || merged.stats.addedExcerpts || merged.stats.mergedNoteConflicts);

      if (delta.hasChanges || remoteHasChanges) {
        if (box) box.textContent = `⏳ 3/3 جاري رفع التحديثات التفاضلية (${delta.changedCount} تغيير / ${delta.unchangedCount} ثابت)...`;
        const prep = window.GoldSyncOffline.prepareSafeCloudPayload({
          app: 'AL-MIZAN-V85.0', updatedAt: new Date().toISOString(),
          _deltaMeta: { changedCount: delta.changedCount, unchangedCount: delta.unchangedCount, totalTracked: delta.totalTracked },
          prefs,
          experiencePrefs: window.GoldExperience ? window.GoldExperience.getPrefs() : null,
          studioCfg: window.GoldStudio ? window.GoldStudio.getConfig() : null,
          knowledgeTree: window.GoldEncyclopedia ? window.GoldEncyclopedia.getTree() : null,
          paraHighlights: window.GoldEncyclopedia ? window.GoldEncyclopedia.getAllHighlightsBackup() : null,
          savedArticles: merged.savedArticles, bookmarksList: merged.bookmarksList, excerptsList: merged.excerptsList
        });
        await window.GoldSyncOffline.postToCloud(url, { action: 'push', email, payload: prep.payload }, 1);
      }

      const nowStr = new Date().toLocaleString('ar');
      prefs.lastCloudSync = nowStr; savePrefs();
      window.GoldSyncOffline.markSynced(nowStr);
      if (window.GoldSyncOffline.commitSyncSnapshot) {
        window.GoldSyncOffline.commitSyncSnapshot({ prefs, savedArticles: merged.savedArticles, bookmarksList: merged.bookmarksList, excerptsList: merged.excerptsList });
      }
      await reloadVault();
      await renderVaultHistoryAndHealth();
      renderSettingsForms();
      const s = merged.stats;
      const summary = `✓ مزامنة ذكية ناجحة (${nowStr}) • +${s.addedSaved} محفوظ، +${s.addedExcerpts} اقتباس${s.mergedNoteConflicts ? `، دمج ${s.mergedNoteConflicts} تعارض ملاحظات بأمان` : ''}`;
      if (box) box.textContent = summary;
      showToast(summary, 'success');
    } catch (err) {
      const em = '❌ ' + (err.message || 'تعذرت المزامنة الذكية');
      if (box) box.textContent = em;
      if (window.GoldHealth) window.GoldHealth.recordError('smartSync', err && err.message ? err.message : em);
      showToast(em, 'error');
    } finally {
      isSyncInFlight = false;
    }
  }


  function refreshWidgetsAndPreview(pushNative = false) { if (window.GoldUIStudio) window.GoldUIStudio.refreshWidgetsAndPreview(pushNative); }
  function renderStudioAndExperienceForms() { if (window.GoldUIStudio) window.GoldUIStudio.renderStudioAndExperienceForms(); }
  function handleDeepLinkRoute(route) { if (window.GoldUIStudio) window.GoldUIStudio.handleDeepLinkRoute(route); }

  function renderSectionsHome() { if (window.GoldUISections) window.GoldUISections.renderSectionsHome(); }
  function openSection(disc) { if (window.GoldUISections) window.GoldUISections.openSection(disc); }
  function switchSectionTab(stab) { if (window.GoldUISections) window.GoldUISections.switchSectionTab(stab); }
  function openFullBookChapters(book) { return window.GoldUISections ? window.GoldUISections.openFullBookChapters(book) : Promise.resolve(); }
  function loadMoreSectionBooks(r = false, f = false) { return window.GoldUISections ? window.GoldUISections.loadMoreSectionBooks(r, f) : Promise.resolve(); }
  function loadMoreSectionPapers(r = false, f = false) { return window.GoldUISections ? window.GoldUISections.loadMoreSectionPapers(r, f) : Promise.resolve(); }
  function renderSectionTerms(disc) { if (window.GoldUISections) window.GoldUISections.renderSectionTerms(disc); }

  function extractFreeFlashcards(art, maxCards = 10) {
    const body = cleanImportedText(art.body || '');
    if (!body || body.length < 60) return [];
    const lines = body.split(/\n+/).map((l) => l.trim()).filter((l) => l.length >= 20);
    const cards = [], seen = new Set();
    for (let i = 0; i < lines.length && cards.length < maxCards; i++) {
      const ln = lines[i];
      if (ln.startsWith('#') && i + 1 < lines.length) {
        const h = ln.replace(/^#+\s*/, '').trim();
        const a = lines[i + 1].replace(/^[-*•>\s]+/, '').trim().slice(0, 260);
        if (h.length >= 5 && a.length >= 22 && !seen.has(h)) {
          seen.add(h);
          cards.push({ id: `fc-${Date.now()}-${cards.length}`, articleId: art.id, articleTitle: art.title || 'ملف', text: `س: ${h}\nج: ${a}`, createdAt: Date.now() });
        }
      }
    }
    return cards;
  }

  function renderSm2Vault() {
    const cntEl = document.getElementById('libSm2Cnt');
    if (cntEl) cntEl.textContent = String(excerptsList.length);
    const now = Date.now();
    const due = excerptsList.filter((ex) => !(prefs.sm2DueMap && prefs.sm2DueMap[ex.id]) || prefs.sm2DueMap[ex.id] <= now);
    const stage = document.getElementById('libSm2Stage');
    if (stage) {
      if (!due.length) {
        stage.innerHTML = `<p class="muted-sm">${excerptsList.length ? '✓ أنجزت جميع بطاقات المراجعة المستحقة اليوم.' : 'المس أي فقرة داخل أي كتاب أو مقال واضغط «🔖 اقتباس SM-2» لتظهر هنا للمراجعة المتباعدة.'}</p>`;
      } else {
        const cur = due[0];
        stage.innerHTML = `<div class="mt-card"><div class="row-between" style="margin-bottom:4px;"><span class="pill">جلسة اليوم: ${Math.min(15, due.length)} / ${due.length}</span><span class="muted-sm">${escapeHtml(smartClip(cur.articleTitle || '', 36))}</span></div><p style="font-family:var(--font-read); white-space:pre-line; margin:6px 0 9px; line-height:1.75;">«${escapeHtml(cur.text)}»</p><div class="grid-3"><button type="button" id="sm2HardBtn" class="btn-secondary btn-xs">غداً (+1ي)</button><button type="button" id="sm2GoodBtn" class="btn-primary btn-xs">جيد (+4ي)</button><button type="button" id="sm2EasyBtn" class="btn-gold btn-xs">متقن (+10ي)</button></div></div>`;
        const b1 = document.getElementById('sm2HardBtn'), b2 = document.getElementById('sm2GoodBtn'), b3 = document.getElementById('sm2EasyBtn');
        const rateFsrs = (r) => {
          const nxt = (window.GoldEncyclopedia && window.GoldEncyclopedia.computeFsrsNextDue) ? window.GoldEncyclopedia.computeFsrsNextDue(cur.id, r) : { dueTs: Date.now() + (r === 'hard' ? 1 : (r === 'easy' ? 10 : 4)) * 86400000, days: r === 'hard' ? 1 : (r === 'easy' ? 10 : 4) };
          prefs.sm2DueMap[cur.id] = nxt.dueTs; savePrefs(); renderSm2Vault();
          showToast(`FSRS: المراجعة القادمة بعد ${nxt.days} يوم ✓`, 'info');
        };
        if (b1) b1.addEventListener('click', () => rateFsrs('hard'));
        if (b2) b2.addEventListener('click', () => rateFsrs('good'));
        if (b3) b3.addEventListener('click', () => rateFsrs('easy'));
      }
    }
    const listEl = document.getElementById('libExcerptsList');
    if (listEl) {
      listEl.innerHTML = '';
      excerptsList.slice(0, 30).forEach((ex) => {
        const c = document.createElement('div'); c.className = 'mt-card';
        c.innerHTML = `<div class="row-between"><strong style="font-size:0.8rem;">${escapeHtml(smartClip(ex.articleTitle || '', 36))}</strong><button type="button" class="btn-link rm-ex" style="color:var(--danger);">حذف</button></div><p class="muted-sm" style="white-space:pre-line; margin-top:4px;">«${escapeHtml(smartClip(ex.text, 230))}»</p>`;
        c.querySelector('.rm-ex').addEventListener('click', async () => { const snap = { ...ex }; const trRec = await window.GoldVault.moveToTrash({ storeName: STORES.EXCERPTS, item: snap, label: ex.articleTitle || ex.text }); await del(STORES.EXCERPTS, ex.id); await reloadVault(); await renderTrashVault(); showToast('نُقل الاقتباس لسلة المحذوفات (7 أيام)', 'warning', async () => { if (trRec && trRec.key) await del(STORES.AI_CACHE, trRec.key).catch(() => {}); await put(STORES.EXCERPTS, snap); await reloadVault(); await renderTrashVault(); showToast('تمت استعادة الاقتباس ✓', 'success'); }); });
        listEl.appendChild(c);
      });
    }
  }

  function recordSearchQuery(q) {
    const clean = String(q || '').trim();
    if (clean.length < 2) return;
    prefs.searchHistory = [clean, ...(prefs.searchHistory || []).filter((x) => x !== clean)].slice(0, 8);
    savePrefs();
    renderSearchHistoryChips();
  }

  function renderSearchHistoryChips() {
    const list = Array.isArray(prefs.searchHistory) ? prefs.searchHistory : [];
    const renderInto = (containerId, onPick) => {
      const box = document.getElementById(containerId);
      if (!box) return;
      box.innerHTML = '';
      if (!list.length) return;
      list.forEach((term) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'f-chip';
        b.textContent = `🕒 ${term.slice(0, 24)}`;
        b.addEventListener('click', () => onPick(term));
        box.appendChild(b);
      });
    };
    renderInto('recentSearchChips', (term) => {
      const inp = document.getElementById('offlineSearchInp');
      inp.value = term; runInstantOfflineSearch(term);
    });
    renderInto('acadRecentChips', (term) => {
      const inp = document.getElementById('acadSearchInp');
      inp.value = term; runUnifiedSearch(true);
    });
  }

  function setPaletteActive(newIdx) {
    if (!palActionRefs.length) { palActiveIdx = -1; return; }
    if (palActiveIdx >= 0 && palActionRefs[palActiveIdx]) palActionRefs[palActiveIdx].el.classList.remove('pal-active');
    palActiveIdx = (newIdx + palActionRefs.length) % palActionRefs.length;
    const item = palActionRefs[palActiveIdx];
    item.el.classList.add('pal-active');
    item.el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function runInstantOfflineSearch(rawQ) {
    const q = normalizeArabic(String(rawQ || '').trim());
    const box = document.getElementById('offlineSearchResults');
    if (!box) return;
    palActionRefs = [];
    palActiveIdx = -1;
    box.innerHTML = '';

    if (q.length < 2) {
      const hdr = document.createElement('div'); hdr.className = 'pal-cat-hdr';
      hdr.textContent = 'أوامر واستعلامات مقترحة للانطلاق السريع:';
      box.appendChild(hdr);
      const wrap = document.createElement('div'); wrap.className = 'cmp-tags'; wrap.style.marginBottom = '10px';
      (window.GoldIntel.SUGGESTED_COMMANDS || []).forEach((s) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'f-chip';
        b.textContent = s.label;
        b.addEventListener('click', () => {
          const inp = document.getElementById('offlineSearchInp');
          inp.value = s.q; runInstantOfflineSearch(s.q);
        });
        wrap.appendChild(b);
      });
      box.appendChild(wrap);
      return;
    }

    const pushRow = (catLabel, { badge, title, sub, isCmd = false, onOpen }) => {
      if (catLabel && !box.querySelector(`[data-pcat="${catLabel}"]`)) {
        const ch = document.createElement('div'); ch.className = 'pal-cat-hdr'; ch.dataset.pcat = catLabel; ch.textContent = catLabel;
        box.appendChild(ch);
      }
      const btn = document.createElement('button'); btn.type = 'button';
      btn.className = isCmd ? 'cmd-hit-card' : 'pal-row';
      btn.innerHTML = `<div class="row-between" style="margin-bottom:3px;"><span class="pill ${isCmd ? 'open' : ''}">${escapeHtml(badge)}</span><span style="color:var(--accent-ink); font-weight:800; font-size:0.73rem;">${isCmd ? 'تنفيذ ←' : 'فتح ←'}</span></div><strong style="display:block; font-size:0.86rem;">${escapeHtml(title)}</strong><span class="muted-sm">${wrapBiDiHtml(escapeHtml(smartClip(String(sub || ''), 110)))}</span>`;
      btn.addEventListener('click', onOpen);
      box.appendChild(btn);
      palActionRefs.push({ el: btn, onOpen });
    };

    const nlCmd = window.GoldIntel.parseNaturalCommand(rawQ);
    if (nlCmd) {
      pushRow('أوامر فورية (أوفلاين)', { badge: 'أمر سريع', title: nlCmd.title, sub: nlCmd.sub, isCmd: true, onOpen: () => executeNaturalCommand(nlCmd) });
    }

    window.GoldAcademic.CURATED_FULL_BOOKS.filter((b) => normalizeArabic(`${b.title} ${b.author || ''} ${b.subtitle || ''}`).includes(q)).slice(0, 5).forEach((b) => {
      pushRow('كتب كاملة بفصولها', { badge: 'كتاب كامل', title: b.title, sub: b.author || '', onOpen: () => { document.getElementById('offlineSearchModal').classList.add('hidden'); openFullBookChapters({ ...b, isFullBook: true, isBookCard: true }); } });
    });

    (window.GOLD_IFRS_MATRIX || []).filter((m) => normalizeArabic(`${m.code} ${m.name} ${m.rule}`).includes(q)).slice(0, 5).forEach((m) => {
      pushRow('معايير IAS / IFRS (أوفلاين)', { badge: m.code, title: m.name, sub: m.rule, onOpen: () => { document.getElementById('offlineSearchModal').classList.add('hidden'); document.getElementById('glossPopTitle').textContent = `${m.code} — ${m.name}`; document.getElementById('glossPopBody').innerHTML = `<p>${escapeHtml(m.rule)}</p>`; document.getElementById('glossModal').classList.remove('hidden'); } });
    });

    window.GoldRAG.searchLibrary(rawQ, getAllLocalMaterials(), 10).forEach(({ article: a }) => {
      pushRow('الدراسات والمكتبة المحلية', { badge: a.isFullBook ? 'محفوظ' : 'دراسة محلية', title: a.title, sub: a.subtitle || a.source || '', onOpen: () => { document.getElementById('offlineSearchModal').classList.add('hidden'); if (a.isFullBook) openFullBookChapters(a); else window.GoldReader.open(a); } });
    });

    (window.GOLD_OFFLINE_GLOSSARY || []).filter((g) => normalizeArabic(`${g.ar} ${g.en} ${g.def}`).includes(q)).slice(0, 6).forEach((g) => {
      pushRow('المعجم الثنائي (170 مصطلحاً)', { badge: g.en, title: g.ar, sub: g.def, onOpen: () => { document.getElementById('offlineSearchModal').classList.add('hidden'); document.getElementById('glossPopTitle').textContent = `${g.ar} (${g.en})`; document.getElementById('glossPopBody').innerHTML = `<p>${escapeHtml(g.def)}</p>${g.ex ? `<p class="muted-sm" style="margin-top:6px;"><strong>مثال:</strong> ${escapeHtml(g.ex)}</p>` : ''}`; document.getElementById('glossModal').classList.remove('hidden'); } });
    });

    if (!palActionRefs.length) {
      box.innerHTML = `<div class="empty-state-v67"><div class="es-ico">${window.GoldIcons ? window.GoldIcons.svg('search', 24) : ''}</div><strong>لا توجد نتائج محلية مطابقة</strong><p class="muted-sm">جرّب البحث في المصادر الأكاديمية الحية عبر تبويب «بحث علمي».</p></div>`;
    } else {
      setPaletteActive(0);
    }
  }

  function handleHardwareBack() {
    const modals = ['appDialogModal', 'paraSmartModal', 'tocModal', 'offlineSearchModal', 'glossModal', 'bookChaptersModal', 'importModal'];
    for (const id of modals) {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('hidden')) { el.classList.add('hidden'); return true; }
    }
    if (window.GoldReader && window.GoldReader.isOpen()) {
      window.GoldReader.close();
      return true;
    }
    const det = document.getElementById('sectionDetailView');
    if (det && det.classList.contains('active')) {
      det.classList.remove('active');
      document.getElementById('sectionsHomeView').classList.add('active');
      window.scrollTo({ top: 0, behavior: 'auto' });
      return true;
    }
    const secTab = document.getElementById('tab-sections');
    if (secTab && !secTab.classList.contains('active')) {
      switchTab('sections');
      return true;
    }
    return false;
  }

  function populateComparisonSelectors() {
    const selA = document.getElementById('cmpSelA'), selB = document.getElementById('cmpSelB');
    if (!selA || !selB) return;
    const mats = getAllLocalMaterials().filter((m) => m && m.body && m.body.length > 80);
    const opts = mats.map((m, i) => `<option value="${escapeHtml(m.id)}">${i + 1}. ${escapeHtml(m.title.slice(0, 52))}</option>`).join('');
    const prevA = selA.value, prevB = selB.value;
    selA.innerHTML = opts; selB.innerHTML = opts;
    if (prevA && mats.some((m) => m.id === prevA)) selA.value = prevA;
    if (prevB && mats.some((m) => m.id === prevB)) selB.value = prevB;
    else if (mats.length > 1) selB.value = mats[1].id;
  }


  const RENDER_BATCH_SIZE = 25;
  function mountProgressiveList(container, items, renderOne) {
    container.innerHTML = '';
    if (!items || !items.length) return;
    let rendered = 0;

    function appendNextBatch() {
      const frag = document.createDocumentFragment();
      const end = Math.min(items.length, rendered + RENDER_BATCH_SIZE);
      for (let i = rendered; i < end; i++) {
        const node = renderOne(items[i], i);
        if (node) frag.appendChild(node);
      }
      rendered = end;
      const oldSent = container.querySelector('.prog-list-sentinel');
      if (oldSent) oldSent.remove();
      container.appendChild(frag);

      if (rendered < items.length) {
        const sent = document.createElement('div');
        sent.className = 'prog-list-sentinel';
        sent.style.cssText = 'text-align:center; padding:8px 0;';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-secondary btn-xs';
        btn.textContent = `عرض المزيد (${items.length - rendered} متبقية) ↓`;
        btn.addEventListener('click', appendNextBatch);
        sent.appendChild(btn);
        container.appendChild(sent);
        if ('IntersectionObserver' in window) {
          const io = new IntersectionObserver((entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              io.disconnect();
              appendNextBatch();
            }
          }, { rootMargin: '180px' });
          io.observe(sent);
        }
      }
    }
    appendNextBatch();
  }

  function renderTrashVault() { return window.GoldUILibrary ? window.GoldUILibrary.renderTrashVault() : Promise.resolve(); }
  function renderEncyclopediaTree() { if (window.GoldUILibrary) window.GoldUILibrary.renderEncyclopediaTree(); }
  function renderReadingProgressDashboard() { if (window.GoldUILibrary) window.GoldUILibrary.renderReadingProgressDashboard(); }
  function renderLibraryBatchManager() { if (window.GoldUILibrary) window.GoldUILibrary.renderLibraryBatchManager(); }

  function isFavoriteDoc(id) {
    return Array.isArray(prefs.favoriteIds) && prefs.favoriteIds.includes(id);
  }
  function toggleFavoriteDoc(id) {
    const arr = Array.isArray(prefs.favoriteIds) ? [...prefs.favoriteIds] : [];
    const idx = arr.indexOf(id);
    if (idx >= 0) arr.splice(idx, 1);
    else arr.unshift(id);
    prefs.favoriteIds = arr;
    savePrefs();
    showToast(idx >= 0 ? 'أُزيل من المفضلة' : 'حُفظ في المفضلة ★', 'info');
    return idx < 0;
  }

  function renderLibraryVault() {
    const q = normalizeArabic(document.getElementById('libFilterInp').value || '');
    let list = [...savedArticles];
    if (libFilterMode === 'books') list = list.filter((a) => a.isFullBook || a.isBookCard);
    else if (libFilterMode === 'papers') list = list.filter((a) => !a.isFullBook && !a.isBookCard);
    else if (libFilterMode === 'fav') list = list.filter((a) => Array.isArray(prefs.favoriteIds) && prefs.favoriteIds.includes(a.id));
    else if (libFilterMode === 'notes') list = list.filter((a) => Boolean((prefs.personalNotes || {})[a.id]));
    else if (libFilterMode === 'unread') list = list.filter((a) => !(prefs.readIds || []).includes(a.id) && (Number((prefs.progressMap || {})[a.id]) || 0) < 10);
    else if (libFilterMode === 'hl') list = list.filter((a) => window.GoldEncyclopedia && Object.keys(window.GoldEncyclopedia.getDocHighlights(a.id) || {}).length > 0);
    else if (libFilterMode === 'rawpdf') list = list.filter((a) => Boolean(a.rawFileId));
    if (q.length >= 2) list = list.filter((a) => normalizeArabic(`${a.title} ${a.author || ''} ${a.subtitle || ''} ${a.category || ''} ${(window.GoldEncyclopedia ? window.GoldEncyclopedia.getDocTags(a.id).join(' ') : '')}`).includes(q));

    if (libSortMode === 'alpha') list.sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'ar'));
    else if (libSortMode === 'progress') list.sort((a, b) => (Number((prefs.progressMap || {})[b.id]) || 0) - (Number((prefs.progressMap || {})[a.id]) || 0));

    document.getElementById('libSavedCnt').textContent = String(savedArticles.length);
    const totSec = (Number(prefs.readingSeconds) || 0) + (Number(prefs.listeningSeconds) || 0);
    document.getElementById('libHoursVal').textContent = formatArabicDuration(totSec);

    const box = document.getElementById('libSavedList'); box.innerHTML = '';
    if (!list.length) {
      box.innerHTML = savedArticles.length
        ? '<div class="empty-box">لا توجد نتائج مطابقة لهذا الفلتر.</div>'
        : '<div class="empty-box"><p style="margin-bottom:9px;">مكتبتك المحفوظة فارغة بعد — ابدأ ببناء موسوعتك الشخصية:</p><div class="grid-2"><button type="button" class="btn-gold btn-xs empty-imp-act">استيراد ملف PDF +</button><button type="button" class="btn-secondary btn-xs empty-src-act">ابحث في الموسوعة</button></div></div>';
      const eImp = box.querySelector('.empty-imp-act'); if (eImp) eImp.addEventListener('click', () => document.getElementById('importModal').classList.remove('hidden'));
      const eSrc = box.querySelector('.empty-src-act'); if (eSrc) eSrc.addEventListener('click', () => switchTab('search'));
    } else {
      list.forEach((art, idx) => {
        const pct = Number((prefs.progressMap || {})[art.id]) || 0;
        const hasNote = Boolean((prefs.personalNotes || {})[art.id]);
        const c = document.createElement('div'); c.className = 'item-card';
        c.innerHTML = `
          <div class="item-head">
            <div class="item-num">${idx + 1}</div>
            <div class="item-info">
              <div class="item-badges">
                ${pct > 0 ? `<span class="pill ${pct >= 85 ? 'open' : ''}">${pct}%</span>` : ''}
                ${hasNote ? '<span class="pill">📝 ملاحظة</span>' : ''}
                ${(window.GoldEncyclopedia ? window.GoldEncyclopedia.getDocTags(art.id) : []).slice(0, 3).map((t) => `<span class="pill">#${escapeHtml(t)}</span>`).join('')}
              </div>
              <h4>${art.isFullBook || art.isBookCard ? '📖 ' : ''}${escapeHtml(art.title)}</h4>
              <p>${wrapBiDiHtml(escapeHtml(smartClip(art.subtitle || art.source || '', 120)))}</p>
            </div>
          </div>
          <div class="item-foot">
            <span class="muted-sm">${art.isFullBook ? escapeHtml(art.pages || 'كتاب كامل') : estimateReadTimeLabel(art.body || '')}</span>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn-link d-tag" style="font-size:0.78rem;">#وسم</button>
              <button type="button" class="btn-link d-fav" style="color:var(--accent); font-size:0.95rem;">${(prefs.favoriteIds || []).includes(art.id) ? '★' : '☆'}</button>
              <button type="button" class="btn-link d-del" style="color:var(--danger);">حذف</button>
              <button type="button" class="btn-gold btn-xs d-open">${art.isFullBook ? 'الفصول 📖' : 'قراءة ←'}</button>
            </div>
          </div>`;
        const openSaved = () => (art.isFullBook ? openFullBookChapters(art) : window.GoldReader.open(art));
        c.querySelector('.item-head').addEventListener('click', openSaved);
        c.querySelector('.d-open').addEventListener('click', openSaved);
        c.querySelector('.d-tag').addEventListener('click', async () => {
          if (!window.GoldEncyclopedia) return;
          const curT = window.GoldEncyclopedia.getDocTags(art.id).join(', ');
          const val = await openCustomDialog({ title: 'وسوم المرجع (مفصولة بفاصلة)', inputs: [{ placeholder: 'مثال: IFRS15, مقاولات, ماجستير', value: curT }], okLabel: 'حفظ الوسوم ✓' });
          if (val === null) return;
          window.GoldEncyclopedia.setDocTags(art.id, val);
          renderLibraryVault();
          showToast('تم تحديث وسوم المرجع ✓', 'success');
        });
        c.querySelector('.d-fav').addEventListener('click', () => {
          const isF = toggleFavoriteDoc(art.id);
          c.querySelector('.d-fav').textContent = isF ? '★' : '☆';
          if (libFilterMode === 'fav') renderLibraryVault();
        });
        c.querySelector('.d-del').addEventListener('click', async () => {
          const snapshot = { ...art };
          const trRec = await window.GoldVault.moveToTrash({ storeName: STORES.SAVED, item: snapshot, label: art.title });
          await del(STORES.SAVED, art.id);
          window.GoldSyncOffline.markLocalChange('delete_saved', art.id);
          await reloadVault();
          await renderTrashVault();
          showToast('نُقل المرجع لسلة المحذوفات (7 أيام)', 'warning', async () => {
            if (trRec && trRec.key) await del(STORES.AI_CACHE, trRec.key).catch(() => {});
            await put(STORES.SAVED, snapshot);
            await reloadVault();
            showToast('تم التراجع واستعادة المرجع ✓', 'success');
          });
        });
        box.appendChild(c);
      });
    }

    const qsBox = document.getElementById('libQuickSumsList');
    if (qsBox) {
      qsBox.innerHTML = '';
      getBuiltInBooks().forEach((bk, idx) => {
        const r = document.createElement('div'); r.className = 'mt-card'; r.style.cursor = 'pointer';
        r.innerHTML = `<div class="row-between"><strong style="font-size:0.84rem;">${idx + 1}. ${escapeHtml(bk.title)}</strong><span class="pill">ملخص ←</span></div><p class="muted-sm" style="margin-top:3px;">${wrapBiDiHtml(escapeHtml(smartClip(bk.subtitle || '', 105)))}</p>`;
        r.addEventListener('click', () => window.GoldReader.open(bk));
        qsBox.appendChild(r);
      });
    }

    renderSm2Vault();
    populateComparisonSelectors();

    document.getElementById('libBmCnt').textContent = String(bookmarksList.length);
    const bmBox = document.getElementById('libBookmarksList'); bmBox.innerHTML = '';
    const all = getAllLocalMaterials();
    if (!bookmarksList.length) bmBox.innerHTML = '<p class="muted-sm">لا توجد إشارات مرجعية بعد.</p>';
    bookmarksList.forEach((bm) => {
      const c = document.createElement('div'); c.className = 'mt-card';
      c.innerHTML = `<div class="row-between"><strong>🔖 ${escapeHtml(bm.label)}</strong><div style="display:flex; gap:6px;"><button type="button" class="btn-gold btn-xs go">فتح</button><button type="button" class="btn-link rm" style="color:var(--danger);">حذف</button></div></div>`;
      c.querySelector('.go').addEventListener('click', () => { const a = all.find((x) => x.id === bm.articleId); if (a) { prefs.scrollPositions[a.id] = bm.scrollY || 0; window.GoldReader.open(a); } });
      c.querySelector('.rm').addEventListener('click', async () => { const snap = { ...bm }; const trRec = await window.GoldVault.moveToTrash({ storeName: STORES.BOOKMARKS, item: snap, label: bm.label }); await del(STORES.BOOKMARKS, bm.id); await reloadVault(); await renderTrashVault(); showToast('نُقلت الإشارة لسلة المحذوفات (7 أيام)', 'warning', async () => { if (trRec && trRec.key) await del(STORES.AI_CACHE, trRec.key).catch(() => {}); await put(STORES.BOOKMARKS, snap); await reloadVault(); await renderTrashVault(); showToast('تمت استعادة الإشارة ✓', 'success'); }); });
      bmBox.appendChild(c);
    });

    const qList = window.GoldAudio.getPodcastQueue();
    document.getElementById('libQueueCnt').textContent = String(qList.length);
    const qBox = document.getElementById('libQueueList'); qBox.innerHTML = '';
    if (!qList.length) qBox.innerHTML = '<p class="muted-sm">أضف أي كتاب أو مقال بضغط زر 🎧 للاستماع المتتابع أوفلاين.</p>';
    qList.forEach((art, i) => {
      const r = document.createElement('div'); r.className = 'mt-card';
      r.innerHTML = `<div class="row-between"><strong style="font-size:0.82rem;">${i + 1}. ${escapeHtml(art.title.slice(0, 42))}</strong><button type="button" class="btn-link rmq" style="color:var(--danger);">✕</button></div>`;
      r.querySelector('.rmq').addEventListener('click', () => { window.GoldAudio.removeFromPodcastQueue(art.id); renderLibraryVault(); });
      qBox.appendChild(r);
    });
  }

  function renderProviderEvidenceList() { if (window.GoldUISearch) window.GoldUISearch.renderProviderEvidenceList(); }
  function renderMegaEnginesChecklist() { if (window.GoldUISearch) window.GoldUISearch.renderMegaEnginesChecklist(); }
  function runUnifiedSearch(reset = true, resumeObj = null) { return window.GoldUISearch ? window.GoldUISearch.runUnifiedSearch(reset, resumeObj) : null; }
  function renderUnifiedGlossary() { if (window.GoldUISearch) window.GoldUISearch.renderUnifiedGlossary(); }

  function applyUiClarityPrefs() { if (window.GoldUISettings) window.GoldUISettings.applyUiClarityPrefs(); }
  function applyTypographyFast() { if (window.GoldUISettings) window.GoldUISettings.applyTypographyFast(); }
  function renderLookGrids() { if (window.GoldUISettings) window.GoldUISettings.renderLookGrids(); }
  function applyLook() { if (window.GoldUISettings) window.GoldUISettings.applyLook(); }
  function populateGeminiModels(d = null) { if (window.GoldUISettings) window.GoldUISettings.populateGeminiModels(d); }
  function renderSettingsForms() { if (window.GoldUISettings) window.GoldUISettings.renderSettingsForms(); }
  function saveAiForms() { return window.GoldUISettings ? window.GoldUISettings.saveAiForms() : Promise.resolve(); }
  function runCloudSync(action) { return window.GoldUISettings ? window.GoldUISettings.runCloudSync(action) : Promise.resolve(); }
  function runSystemSelfAudit() { return window.GoldUISettings ? window.GoldUISettings.runSystemSelfAudit() : Promise.resolve(); }

  async function saveOffline(art, silent = false) {
    const dup = findDuplicate(art, savedArticles);
    if (dup && !silent) art.id = dup.id;
    await put(STORES.SAVED, art);
    window.GoldSyncOffline.markLocalChange();
    await reloadVault();
  }

  async function reloadVault() {
    const [sa, rh, bms, excs] = await Promise.all([
      getAll(STORES.SAVED).catch(() => []),
      getAll(STORES.HISTORY).catch(() => []),
      getAll(STORES.BOOKMARKS).catch(() => []),
      getAll(STORES.EXCERPTS).catch(() => [])
    ]);
    savedArticles = sa;
    readHistory = rh.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 40);
    bookmarksList = bms.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    excerptsList = excs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    renderSectionsHome();
    renderLibraryVault();
    renderReadingProgressDashboard();
    renderLibraryBatchManager();
    refreshWidgetsAndPreview(true);
  }

  function bindAllEvents() {
    document.querySelectorAll('.dock-btn').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    document.getElementById('quickNightBtn').addEventListener('click', () => { prefs.theme = (prefs.theme === 't-navy' ? '' : 't-navy'); savePrefs(); applyLook(); });

    document.getElementById('backToSectionsBtn').addEventListener('click', () => {
      document.getElementById('sectionDetailView').classList.remove('active');
      document.getElementById('sectionsHomeView').classList.add('active');
      window.scrollTo({ top: 0, behavior: 'auto' });
    });
    document.querySelectorAll('#secDetailTabs .seg-tab').forEach((b) => b.addEventListener('click', () => switchSectionTab(b.dataset.stab)));
    document.getElementById('secBooksMoreBtn').addEventListener('click', () => loadMoreSectionBooks(false));
    document.getElementById('secPapersMoreBtn').addEventListener('click', () => loadMoreSectionPapers(false));

    document.getElementById('libFilterInp').addEventListener('input', renderLibraryVault);
    document.getElementById('libExportHtmlBtn').addEventListener('click', () => {
      const notesEntries = Object.entries(prefs.personalNotes || {}).filter(([, v]) => v);
      const allById = new Map(getAllLocalMaterials().map((x) => [x.id, x.title]));
      const notesHtml = notesEntries.length ? `<section style="margin-bottom:28px;"><h2>📝 ملاحظاتي الشخصية (${notesEntries.length})</h2>${notesEntries.map(([id, txt]) => `<div style="border-right:4px solid #C59B38;padding:10px;background:#FFFDF7;margin-bottom:10px;"><strong>${escapeHtml(allById.get(id) || id)}</strong><p style="white-space:pre-line;">${escapeHtml(txt)}</p></div>`).join('')}</section>` : '';
      const quotesHtml = excerptsList.length ? `<section style="margin-bottom:28px;"><h2>🔖 اقتباساتي وبطاقات SM-2 (${excerptsList.length})</h2>${excerptsList.map((e, i) => `<blockquote style="border-right:4px solid #1B7F5C;padding:10px;background:#F4F9F6;margin-bottom:8px;"><strong>${i + 1}. ${escapeHtml(e.articleTitle || '')}</strong><p style="white-space:pre-line;">${escapeHtml(e.text)}</p></blockquote>`).join('')}</section>` : '';
      const list = savedArticles.length ? savedArticles : getBuiltInEssays().slice(0, 15);
      const artsHtml = list.map((a, i) => `<article style="margin-bottom:28px;border-bottom:2px solid #cbd5e1;padding-bottom:18px;"><h2>${i + 1}. ${escapeHtml(a.title)}</h2>${renderEditorialMarkdown(a.body || '')}</article>`).join('');
      downloadFile(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>ملف الميزان الدراسي</title></head><body style="font-family:Tahoma,Arial,sans-serif;max-width:820px;margin:20px auto;padding:14px;line-height:1.9;"><h1>ملف الميزان المحاسبي الدراسي (V63.0)</h1>${notesHtml}${quotesHtml}${artsHtml}</body></html>`, `al-mizan-study-dossier-${new Date().toISOString().slice(0, 10)}.html`, 'text/html;charset=utf-8');
      showToast('تم تنزيل ملفك الدراسي الكامل (ملاحظات + اقتباسات + مراجع) ↓');
    });
    document.getElementById('libManualBtn').addEventListener('click', async () => {
      const res = await openCustomDialog({
        title: '+ إضافة مرجع أو كتاب يدوياً',
        message: 'أدخل عنوان الكتاب أو البحث والمؤلف لحفظه في مكتبتك.',
        inputs: [
          { placeholder: 'عنوان الكتاب أو البحث *' },
          { placeholder: 'اسم المؤلف (اختياري)' }
        ],
        okLabel: 'حفظ وفتح ✓'
      });
      if (!res || !res[0]) return;
      const [title, author] = res;
      const art = { id: 'man-' + Date.now(), pillar: 'accounting', isBookCard: true, title, author: author || '', subtitle: 'مرجع مضاف يدوياً', source: 'يدوي', lang: /[\u0600-\u06FF]/.test(title) ? 'ar' : 'en', body: `## ${title}\n- **المؤلف:** ${author || '—'}\n\nيمكنك فتح تبويب التحليل العلمي AI لتوليد شرح أو ملخص لهذا المرجع.` };
      await saveOffline(art, true);
      showToast('تمت إضافة المرجع إلى مكتبتك ✓', 'success');
      window.GoldReader.open(art);
    });
    document.getElementById('playQueueBtn').addEventListener('click', () => {
      const first = window.GoldAudio.popNextFromPodcastQueue();
      if (!first) { showToast('القائمة فارغة.'); return; }
      renderLibraryVault(); window.GoldReader.open(first);
      setTimeout(() => { const p = document.getElementById('rdrListenBtn'); if (p) p.click(); }, 300);
    });
    document.getElementById('clearQueueBtn').addEventListener('click', async () => { if (!window.GoldAudio.getPodcastQueue().length) return; if (!(await openCustomDialog({ title: 'مسح قائمة الاستماع؟', message: 'سيتم تفريغ جميع العناصر من قائمة الاستماع فقط دون حذفها من مكتبتك.', okLabel: 'مسح القائمة', danger: true }))) return; window.GoldAudio.clearPodcastQueue(); renderLibraryVault(); showToast('تم مسح قائمة الاستماع', 'info'); });

    document.querySelectorAll('#searchModeTabs .seg-tab').forEach((b) => b.addEventListener('click', () => {
      document.querySelectorAll('#searchModeTabs .seg-tab').forEach((x) => x.classList.toggle('active', x === b));
      document.querySelectorAll('#tab-search > .sub-view').forEach((v) => v.classList.remove('active'));
      document.getElementById(`smode-${b.dataset.smode}`).classList.add('active');
    }));
    document.getElementById('runAcadSearchBtn').addEventListener('click', () => runUnifiedSearch(true));
    document.getElementById('acadSearchInp').addEventListener('keydown', (e) => { if (e.key === 'Enter') runUnifiedSearch(true); });
    document.getElementById('acadSearchMoreBtn').addEventListener('click', () => runUnifiedSearch(false));
    document.getElementById('summarizeBookByNameBtn').addEventListener('click', async () => {
      const name = document.getElementById('acadSearchInp').value.trim() || (await openCustomDialog({ title: '✦ تلخيص كتاب بالاسم', message: 'اكتب اسم الكتاب المحاسبي أو الاقتصادي المطلوب تلخيصه:', inputs: [{ placeholder: 'مثال: مبادئ المحاسبة الإدارية — غاريسون' }], okLabel: 'تلخيص الآن' })); if (!name) return;
      showToast(`جاري تلخيص «${name}»...`);
      try {
        const res = await window.GoldGemini.generateBookSummaryByTitle(name);
        const groundingNotice = '> [!rule] تنبيه أمانة علمية (NIST AI RMF)\n> الملف غير متوفر محلياً — هذا عرض معرفي عام مولّد بالذكاء الاصطناعي من اسم الكتاب فقط وليس استخلاصاً مباشراً من النص الأصلي، ويلزم التحقق منه عند الاستشهاد الأكاديمي.\n\n';
        const art = { id: 'sum-' + Date.now(), pillar: 'theory', isBookCard: true, title: `عرض معرفي (AI): ${name}`, subtitle: 'عرض عام مولّد بالذكاء — الملف غير متوفر محلياً', source: `${res.meta} • مولّد آلياً`, lang: 'ar', body: groundingNotice + res.text };
        await saveOffline(art, true); window.GoldReader.open(art);
      } catch (err) { showToast(err.message); }
    });
    document.getElementById('runRagBtn').addEventListener('click', async () => {
      const q = document.getElementById('ragQuestionInp').value.trim(); if (!q) return;
      const out = document.getElementById('ragOutBox'), cBox = document.getElementById('ragCitesBox');
      out.classList.remove('hidden'); cBox.innerHTML = ''; out.textContent = 'جاري البحث الهجين في مكتبتك...';
      const all = getAllLocalMaterials();
      const hits = window.GoldRAG.hybridRetrieveAttributed(q, all, 5);
      if (!hits.length) { out.textContent = 'لم يُعثر في مكتبتك المحلية على مرجع كافٍ لهذا السؤال.'; return; }
      hits.forEach((h, i) => {
        const c = document.createElement('div'); c.className = 'mt-card';
        c.innerHTML = `<div class="row-between"><strong>[مرجع ${i + 1}] ${escapeHtml(h.title)}</strong><button type="button" class="btn-link oc">فتح ←</button></div><span class="muted-sm">${escapeHtml(h.heading)} • فقرة ${h.paraIndex}</span>`;
        c.querySelector('.oc').addEventListener('click', () => window.GoldReader.open(h.article));
        cBox.appendChild(c);
      });
      try {
        const res = await window.GoldGemini.askMyLibraryStrictRag(q, hits, (t) => { out.innerHTML = renderEditorialMarkdown(t); });
        out.innerHTML = '<div class="pill" style="margin-bottom:8px;">🤖 توليف مولّد بالذكاء الاصطناعي من مصادرك المحلية الموثّقة أعلاه</div>' + renderEditorialMarkdown(res.text);
      } catch (err) { out.innerHTML = `<p class="err-text">${escapeHtml(err.message)}</p>`; }
    });
    document.getElementById('glossFilterInp').addEventListener('input', renderUnifiedGlossary);
    document.getElementById('exportGlossCsvBtn').addEventListener('click', () => {
      const rows = [['النوع', 'العربي', 'EN / الرمز', 'التعريف']];
      (window.GOLD_IFRS_MATRIX || []).forEach((m) => rows.push(['IFRS', m.name, m.code, m.rule]));
      (window.GOLD_OFFLINE_GLOSSARY || []).forEach((g) => rows.push(['مصطلح', g.ar, g.en, g.def]));
      downloadFile('\uFEFF' + rows.map((r) => r.map((c) => `"${String(c || '').replace(/"/g, '""')}"`).join(',')).join('\n'), 'al-mizan-glossary-ifrs.csv', 'text/csv;charset=utf-8');
      showToast('تم تنزيل المعجم و IFRS ↓');
    });

    document.querySelectorAll('#settingsTabs .seg-tab').forEach((b) => b.addEventListener('click', () => {
      document.querySelectorAll('#settingsTabs .seg-tab').forEach((x) => x.classList.toggle('active', x === b));
      document.querySelectorAll('#tab-settings > .sub-view').forEach((v) => v.classList.remove('active'));
      document.getElementById(`set-${b.dataset.set}`).classList.add('active');
    }));
    document.querySelectorAll('[data-font]').forEach((b) => b.addEventListener('click', () => { prefs.font = b.dataset.font; savePrefs(); applyLook(); }));
    const umSel = document.getElementById('uiModeSel');
    if (umSel) umSel.addEventListener('change', (e) => { prefs.uiMode = e.target.value; savePrefs(); applyUiClarityPrefs(); showToast(prefs.uiMode === 'simple' ? 'تم تفعيل الوضع المبسّط للتركيز ✓' : 'تم تفعيل الوضع المتقدم الكامل ✓', 'info'); });
    const udSel = document.getElementById('uiDensitySel');
    if (udSel) udSel.addEventListener('change', (e) => { prefs.uiDensity = e.target.value; savePrefs(); applyUiClarityPrefs(); showToast('تم تحديث كثافة البطاقات ✓', 'info'); });
    document.getElementById('fontSizeSlider').addEventListener('input', (e) => { prefs.fontSize = Number(e.target.value); savePrefs(); applyTypographyFast(); });
    document.getElementById('lineHeightSlider').addEventListener('input', (e) => { prefs.lineHeight = Number(e.target.value); savePrefs(); applyTypographyFast(); });
    document.getElementById('resetLookBtn').addEventListener('click', () => { prefs.theme = ''; prefs.font = 'font-naskh'; prefs.fontSize = 18; prefs.lineHeight = 1.95; prefs.selectedIcon = 'icon-01.png'; if (window.GoldStudio) window.GoldStudio.resetStudioDefaults(); savePrefs(); applyLook(); renderStudioAndExperienceForms(); showToast('تمت استعادة المظهر والإعدادات الافتراضية ✓', 'info'); });

    document.getElementById('saveAiBtn').addEventListener('click', async () => { await saveAiForms(); showToast('تم حفظ إعدادات الذكاء الاصطناعي ✓'); });
    document.getElementById('testGemBtn').addEventListener('click', async () => {
      await saveAiForms(); const fb = document.getElementById('aiFbLine'); fb.textContent = 'جاري فحص Gemini وجلب النماذج...';
      try { const ms = await window.GoldGemini.discoverModels('free'); populateGeminiModels(ms); await saveAiForms(); fb.textContent = `✓ متصل — تم اكتشاف ${ms.length} نموذجاً`; }
      catch (err) { fb.textContent = `❌ ${err.message}`; }
    });
    document.getElementById('testPrimaryAiBtn').addEventListener('click', async () => {
      await saveAiForms(); const fb = document.getElementById('aiFbLine'); fb.textContent = 'جاري اختبار المزود الأساسي...';
      try { fb.textContent = await window.GoldAIProviders.testProvider(document.getElementById('aiPrimSel').value); }
      catch (err) { fb.textContent = `❌ ${err.message}`; }
    });
    document.getElementById('voiceSel').addEventListener('change', (e) => { window.GoldAudio.setPreferredVoice(e.target.value); showToast('تم حفظ الصوت ✓'); });
    document.getElementById('slowNumChk').addEventListener('change', (e) => { prefs.autoSlowNumbers = e.target.checked; savePrefs(); window.GoldAudio.setAutoSlowNumbers(e.target.checked); });
    document.getElementById('testVoiceBtn').addEventListener('click', () => window.GoldAudio.startWordSyncedPlayback({ title: 'اختبار الصوت', articleId: 'test-v60', plainText: 'مرحباً بك في الميزان المحاسبي. القراءة الصوتية المحلية تعمل بوضوح تام.' }));

    document.getElementById('saveCloudBtn').addEventListener('click', () => { prefs.cloudEmail = document.getElementById('cloudEmailInp').value.trim(); prefs.cloudUrl = document.getElementById('cloudUrlInp').value.trim(); savePrefs(); showToast('تم حفظ بيانات السحابة ✓'); });
    document.getElementById('cloudPushBtn').addEventListener('click', () => runCloudSync('push'));
    document.getElementById('cloudPullBtn').addEventListener('click', () => runCloudSync('pull'));
    document.getElementById('cloudTestBtn').addEventListener('click', () => runCloudSync('ping'));
    document.getElementById('runSystemAuditBtn').addEventListener('click', runSystemSelfAudit);

    document.getElementById('exportJsonBtn').addEventListener('click', async () => {
      const scope = document.getElementById('backupScopeSel').value || 'full';
      const pass = document.getElementById('backupPassInp').value.trim();
      try {
        const payload = await window.GoldVault.buildPortableBackup({ scope, prefs, savedArticles, bookmarksList, excerptsList, password: pass });
        downloadFile(payload, `al-mizan-v84-${scope}-${new Date().toISOString().slice(0, 10)}.json`);
        showToast(pass ? 'تم تنزيل نسخة مشفّرة وموقّعة بـ SHA-256 ✓' : 'تم تنزيل النسخة الموثّقة بـ SHA-256 ↓', 'success');
      } catch (e) { showToast(e.message, 'error'); }
    });

    document.getElementById('importJsonFile').addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const rawTxt = await f.text();
        const report = await window.GoldVault.inspectBackupPayload(rawTxt, () => openCustomDialog({
          title: '🔐 نسخة مشفّرة بـ AES-GCM',
          message: 'أدخل كلمة سر فك التشفير للتحقق من سلامة النسخة:',
          inputs: [{ type: 'password', placeholder: 'كلمة السر...' }],
          okLabel: 'فك التشفير والفحص'
        }));
        const statusLbl = report.checksumStatus === 'verified' ? '✓ بصمة SHA-256 سليمة 100%' : 'نسخة سابقة متوافقة';
        const ok = await openCustomDialog({
          title: 'معاينة النسخة قبل الاستعادة',
          message: `${statusLbl} • النطاق: ${report.scope} • المحتوى: ${report.counts.saved} محفوظ، ${report.counts.notes} ملاحظة، ${report.counts.excerpts} اقتباس، ${report.counts.bookmarks} إشارة. سيتم إنشاء لقطة أمان لحالتك الحالية أولاً ثم الدمج دون فقدان بيانات.`,
          okLabel: 'تأكيد الاستعادة الآمنة ✓'
        });
        if (!ok) { e.target.value = ''; return; }
        const restoreMode = (document.getElementById('restoreModeSel') && document.getElementById('restoreModeSel').value) || 'merge';
        await window.GoldVault.createLocalCheckpoint({ reason: restoreMode === 'replace' ? 'أمان قبل الاستبدال الكامل' : 'أمان قبل الدمج الذكي', prefs, savedArticles, bookmarksList, excerptsList });
        const d = report.data || {};
        if (restoreMode === 'replace' && report.scope !== 'settings') {
          await window.GoldCore.clearStore(STORES.SAVED).catch(() => {});
          await window.GoldCore.clearStore(STORES.BOOKMARKS).catch(() => {});
          await window.GoldCore.clearStore(STORES.EXCERPTS).catch(() => {});
        }
        if (Array.isArray(d.savedArticles)) for (const a of d.savedArticles) await put(STORES.SAVED, a);
        if (Array.isArray(d.bookmarksList)) for (const bm of d.bookmarksList) await put(STORES.BOOKMARKS, bm);
        if (Array.isArray(d.excerptsList)) for (const ex of d.excerptsList) await put(STORES.EXCERPTS, ex);
        if (d.prefs) {
          if (report.scope === 'settings' || restoreMode === 'replace') {
            prefs = { ...prefs, ...d.prefs };
            savePrefs(); applyLook();
          } else {
            mergeRestoredPrefs(d.prefs);
          }
        }
        if (d.experiencePrefs && window.GoldExperience) window.GoldExperience.savePrefs(d.experiencePrefs);
        if (d.studioCfg && window.GoldStudio) window.GoldStudio.saveConfig(d.studioCfg);
        if (Array.isArray(d.knowledgeTree) && window.GoldEncyclopedia) { window.GoldEncyclopedia.saveTree(d.knowledgeTree); renderEncyclopediaTree(); }
        if (d.paraHighlights && window.GoldEncyclopedia) window.GoldEncyclopedia.restoreHighlightsBackup(d.paraHighlights);
        if (Array.isArray(d.customPresets) && d.customPresets.length) {
          try { localStorage.setItem('mizan_v75_custom_themes', JSON.stringify(d.customPresets.slice(0, 15))); } catch {}
        }
        renderStudioAndExperienceForms();
        await reloadVault();
        await renderVaultHistoryAndHealth();
        showToast('تمت الاستعادة الموثّقة بـ SHA-256 بنجاح ✓', 'success');
      } catch (err) {
        showToast(err.message || 'تعذرت الاستعادة — الملف غير صالح.', 'error');
      }
      e.target.value = '';
    });
    document.getElementById('setPinBtn').addEventListener('click', async () => { try { if (PinLock && PinLock.setPin) await PinLock.setPin(document.getElementById('newPinInp').value.trim()); await window.GoldGemini.saveConfig({}); document.getElementById('newPinInp').value = ''; renderSettingsForms(); showToast('تم تفعيل PIN ✓'); } catch (e) { showToast(e.message); } });
    document.getElementById('disablePinBtn').addEventListener('click', async () => { if (PinLock && PinLock.disable) PinLock.disable(); await window.GoldGemini.saveConfig({}); renderSettingsForms(); showToast('تم إلغاء PIN'); });
    document.getElementById('pinUnlockBtn').addEventListener('click', async () => {
      const pin = document.getElementById('pinUnlockInput').value.trim();
      const pinOk = (PinLock && PinLock.verify) ? await PinLock.verify(pin) : false;
      if (pinOk) { await window.GoldGemini.unlockEncryptedKeys(pin);
      if (window.GoldAIProviders && window.GoldAIProviders.unlockEncryptedKeys) await window.GoldAIProviders.unlockEncryptedKeys(pin);
      if (window.GoldGoogleSearch && window.GoldGoogleSearch.unlockEncryptedKeys) await window.GoldGoogleSearch.unlockEncryptedKeys(pin); renderSettingsForms(); document.getElementById('pinLockOverlay').classList.add('hidden'); }
      else { const e = document.getElementById('pinErrorMsg'); e.textContent = 'الرمز غير صحيح.'; e.classList.remove('hidden'); }
    });

    const openImp = () => document.getElementById('importModal').classList.remove('hidden');
    document.getElementById('openImportBtn').addEventListener('click', openImp);
    document.getElementById('libImportBtn').addEventListener('click', openImp);
    document.getElementById('closeImportBtn').addEventListener('click', () => document.getElementById('importModal').classList.add('hidden'));
    document.querySelectorAll('#impModeTabs .seg-tab').forEach((b) => b.addEventListener('click', () => {
      document.querySelectorAll('#impModeTabs .seg-tab').forEach((x) => x.classList.toggle('active', x === b));
      document.querySelectorAll('#importModal .sub-view').forEach((v) => v.classList.remove('active'));
      document.getElementById(`im-${b.dataset.im}`).classList.add('active');
    }));
    document.getElementById('importFileInp').addEventListener('change', async (e) => {
      const first = window.GoldUILibrary ? await window.GoldUILibrary.importMultipleFilesList(e.target.files, true) : null;
      e.target.value = '';
      if (first) {
        document.getElementById('importModal').classList.add('hidden');
        window.GoldReader.open(first);
      }
    });

    document.getElementById('runImpUrlBtn').addEventListener('click', async () => {
      const u = document.getElementById('impUrlInp').value.trim(), lbl = document.getElementById('impUrlLbl');
      lbl.textContent = 'جاري السحب النظيف...';
      try { const art = await window.GoldAcademic.extractCleanUrl(u); await saveOffline(art, true); document.getElementById('importModal').classList.add('hidden'); window.GoldReader.open(art); }
      catch (err) { lbl.textContent = err.message; }
    });
    document.getElementById('saveImpPasteBtn').addEventListener('click', async () => {
      const t = document.getElementById('impTitleInp').value.trim(), b = cleanImportedText(document.getElementById('impBodyInp').value.trim());
      if (!t || !b) return;
      const art = { id: 'paste-' + Date.now(), pillar: 'accounting', title: t, subtitle: 'نص مستورد', source: 'لصق نص', lang: !/[\u0600-\u06FF]/.test(b.slice(0, 300)) ? 'en' : 'ar', body: b };
      await saveOffline(art, true);
      document.getElementById('impTitleInp').value = ''; document.getElementById('impBodyInp').value = '';
      document.getElementById('importModal').classList.add('hidden');
      window.GoldReader.open(art);
    });
    document.getElementById('connStatusPill').addEventListener('click', () => {
      const st = window.GoldSyncOffline.getState();
      if (!window.GoldSyncOffline.isOnline()) {
        showToast('وضع أوفلاين كامل: كل الكتب المحفوظة والدراسات والمعاجم والصوت تعمل 100%.', 'info');
      } else if (st.pendingChanges > 0) {
        runSmartTwoWaySync();
      } else {
        showToast('متصل ومحدّث — لا توجد تعديلات معلّقة ✓', 'success');
      }
    });
    document.getElementById('jumpOfflineSearchBtn').addEventListener('click', () => runShortcutById('search'));

    document.getElementById('cloudSmartSyncBtn').addEventListener('click', runSmartTwoWaySync);
    document.getElementById('autoSyncReconnectChk').addEventListener('change', (e) => {
      window.GoldSyncOffline.saveState({ autoSyncOnReconnect: e.target.checked });
      showToast(e.target.checked ? 'تم تفعيل المزامنة التلقائية الآمنة عند عودة الاتصال ✓' : 'تم إيقاف المزامنة التلقائية', 'info');
    });

    document.getElementById('autoBackupFreqSel').addEventListener('change', (e) => {
      window.GoldVault.saveAutoConfig({ freq: e.target.value });
      showToast('تم حفظ جدول النسخ التلقائي المحلي ✓', 'success');
    });
    document.getElementById('createSnapshotBtn').addEventListener('click', async () => {
      await window.GoldVault.createLocalCheckpoint({ reason: 'لقطة يدوية', prefs, savedArticles, bookmarksList, excerptsList });
      await renderVaultHistoryAndHealth();
      showToast('تم حفظ نقطة استعادة محلية فورية ✓', 'success');
    });
    document.getElementById('clearCacheSafeBtn').addEventListener('click', async () => {
      const ok = await openCustomDialog({
        title: 'تنظيف الكاش المؤقت فقط؟',
        message: 'سيُحذف كاش البحث المؤقت فقط لتوفير المساحة؛ لن تُمس أي كتب محفوظة أو ملاحظات أو اقتباسات أو ترجمات أو نقاط استعادة.',
        okLabel: 'تنظيف آمن ✓'
      });
      if (!ok) return;
      const n = await window.GoldVault.clearDisposableCacheSafely();
      await renderVaultHistoryAndHealth();
      showToast(`تم تنظيف ${n} عنصراً مؤقتاً مع الحفاظ الكامل على بياناتك ✓`, 'success');
    });

    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        runShortcutById('search');
      } else if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement && document.activeElement.tagName) || '')) {
        e.preventDefault();
        runShortcutById('search');
      }
    });

    document.getElementById('exportDiagBtn').addEventListener('click', async () => {
      const report = await window.GoldHealth.buildSanitizedDiagnosticReport({ prefs, version: '85.0' });
      downloadFile(report, `al-mizan-v84-diagnostic-${new Date().toISOString().slice(0, 10)}.txt`, 'text/plain;charset=utf-8');
      showToast('تم تصدير التقرير التشخيصي المعقّم (خالٍ من الأسرار) ✓', 'success');
    });
    document.getElementById('clearErrLogBtn').addEventListener('click', () => {
      window.GoldHealth.clearErrors();
      const perfEl = document.getElementById('diagPerfLine');
      if (perfEl) perfEl.textContent = `⚡ زمن الإقلاع: ${window.GoldHealth.getBootMs()}ms • الأخطاء المسجلة: 0`;
      showToast('تم مسح سجل الأخطاء المحلي ✓', 'info');
    });


    document.getElementById('emptyTrashBtn').addEventListener('click', async () => {
      const items = await window.GoldVault.listTrash();
      if (!items.length) { showToast('سلة المحذوفات فارغة بالفعل.', 'info'); return; }
      const ok = await openCustomDialog({ title: 'تفريغ سلة المحذوفات نهائياً؟', message: `سيُحذف ${items.length} عنصراً من سلة المحذوفات نهائياً ولا يمكن التراجع.`, okLabel: 'تفريغ نهائي', danger: true });
      if (!ok) return;
      await window.GoldVault.emptyTrash();
      await renderTrashVault();
      showToast('تم تفريغ سلة المحذوفات ✓', 'info');
    });

    document.querySelectorAll('.inp-clear-btn[data-clear-for]').forEach((btn) => {
      const inp = document.getElementById(btn.dataset.clearFor);
      if (!inp) return;
      const syncVis = () => btn.classList.toggle('hidden', !inp.value.length);
      inp.addEventListener('input', syncVis);
      btn.addEventListener('click', () => {
        inp.value = '';
        syncVis();
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.focus();
      });
      syncVis();
    });

    document.getElementById('fontSizeDecBtn').addEventListener('click', () => {
      prefs.fontSize = Math.max(15, (Number(prefs.fontSize) || 18) - 1);
      savePrefs(); applyTypographyFast();
    });
    document.getElementById('fontSizeIncBtn').addEventListener('click', () => {
      prefs.fontSize = Math.min(24, (Number(prefs.fontSize) || 18) + 1);
      savePrefs(); applyTypographyFast();
    });
    document.getElementById('lineHeightDecBtn').addEventListener('click', () => {
      prefs.lineHeight = Math.max(1.6, Number(((Number(prefs.lineHeight) || 1.95) - 0.05).toFixed(2)));
      savePrefs(); applyTypographyFast();
    });
    document.getElementById('lineHeightIncBtn').addEventListener('click', () => {
      prefs.lineHeight = Math.min(2.3, Number(((Number(prefs.lineHeight) || 1.95) + 0.05).toFixed(2)));
      savePrefs(); applyTypographyFast();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) savePrefs();
    });

    window.GoldUILibrary.bindEvents();

    window.GoldUIStudio.bindEvents();

    window.GoldUISearch.bindEvents();

    document.querySelectorAll('#homeViewSwitch .vs-btn').forEach((btn) => btn.addEventListener('click', () => {
      prefs.homeViewMode = btn.dataset.vm || 'grid';
      savePrefs();
      renderSectionsHome();
    }));

    document.getElementById('runCompareBtn').addEventListener('click', () => {
      const all = getAllLocalMaterials();
      const a = all.find((x) => x.id === document.getElementById('cmpSelA').value);
      const b = all.find((x) => x.id === document.getElementById('cmpSelB').value);
      const box = document.getElementById('compareOutBox');
      if (!a || !b) { showToast('اختر مرجعين للمقارنة.', 'warning'); return; }
      if (a.id === b.id) { showToast('اختر مرجعين مختلفين للمقارنة.', 'warning'); return; }
      box.innerHTML = window.GoldIntel.buildSideBySideComparisonHtml(a, b);
      showToast('تمت المقارنة الهيكلية بين المرجعين ✓', 'success');
    });

    document.getElementById('offlineSearchInp').addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' && palActionRefs.length) { e.preventDefault(); setPaletteActive(palActiveIdx + 1); }
      else if (e.key === 'ArrowUp' && palActionRefs.length) { e.preventDefault(); setPaletteActive(palActiveIdx - 1); }
      else if (e.key === 'Enter' && palActiveIdx >= 0 && palActionRefs[palActiveIdx]) {
        e.preventDefault();
        if (e.target.value.trim().length >= 2) recordSearchQuery(e.target.value.trim());
        palActionRefs[palActiveIdx].onOpen();
      }
    });

    document.getElementById('toastUndoBtn').addEventListener('click', () => {
      if (toastUndoHandler) {
        const fn = toastUndoHandler;
        toastUndoHandler = null;
        document.getElementById('toast').classList.add('hidden');
        fn();
      }
    });

    document.getElementById('secRefreshBtn').addEventListener('click', () => { if (window.GoldUISections) window.GoldUISections.refreshActiveSection(); });

    document.querySelectorAll('#libSubTabs .seg-tab').forEach((b) => b.addEventListener('click', () => switchLibrarySubTab(b.dataset.lsub)));
    document.addEventListener('click', (e) => {
      const hBtn = e.target && e.target.closest ? e.target.closest('.help-dot[data-help]') : null;
      if (!hBtn) return;
      e.preventDefault(); e.stopPropagation();
      showToast(hBtn.dataset.help, 'info');
    });

    document.querySelectorAll('#libFilterChips .f-chip[data-lf]').forEach((b) => b.addEventListener('click', () => {
      document.querySelectorAll('#libFilterChips .f-chip[data-lf]').forEach((x) => x.classList.toggle('active', x === b));
      libFilterMode = b.dataset.lf || 'all';
      renderLibraryVault();
    }));
    document.getElementById('libSortSel').addEventListener('change', (e) => { libSortMode = e.target.value || 'recent'; renderLibraryVault(); });

    const fab = document.getElementById('scrollTopFab');
    window.addEventListener('scroll', () => { fab.classList.toggle('hidden', window.scrollY < 420); }, { passive: true });
    fab.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') handleHardwareBack(); });

    document.getElementById('openOfflineSearchBtn').addEventListener('click', () => {
      document.getElementById('offlineSearchModal').classList.remove('hidden');
      const inp = document.getElementById('offlineSearchInp');
      inp.focus();
      runInstantOfflineSearch(inp.value);
    });
    document.getElementById('closeOfflineSearchBtn').addEventListener('click', () => document.getElementById('offlineSearchModal').classList.add('hidden'));
    let offSearchTm = null;
    document.getElementById('offlineSearchInp').addEventListener('input', (e) => {
      clearTimeout(offSearchTm);
      offSearchTm = setTimeout(() => runInstantOfflineSearch(e.target.value), 120);
    });
    document.getElementById('exportExcerptsMdBtn').addEventListener('click', () => {
      if (!excerptsList.length) { showToast('لا توجد اقتباسات محفوظة بعد.'); return; }
      const md = '# اقتباساتي وبطاقات SM-2 — AL-MIZAN V63.0\n\n' + excerptsList.map((e, i) => `## ${i + 1}. ${e.articleTitle || ''}\n> ${e.text}\n`).join('\n---\n\n');
      downloadFile(md, `al-mizan-quotes-${new Date().toISOString().slice(0, 10)}.md`, 'text/markdown;charset=utf-8');
      showToast('تم تنزيل الاقتباسات (.md) ↓');
    });
    document.getElementById('exportExcerptsAnkiBtn').addEventListener('click', () => {
      if (!excerptsList.length) { showToast('لا توجد بطاقات بعد.'); return; }
      downloadFile(buildAnkiCsvExport(excerptsList, []), `al-mizan-anki-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8');
      showToast('تم تصدير بطاقات Anki ↓');
    });
    document.getElementById('closeBkChapBtn').addEventListener('click', () => document.getElementById('bookChaptersModal').classList.add('hidden'));
    document.getElementById('bootRepairBtn').addEventListener('click', () => {
      try {
        const safeKeep = { cloudEmail: prefs.cloudEmail, cloudUrl: prefs.cloudUrl, personalNotes: prefs.personalNotes, readIds: prefs.readIds, progressMap: prefs.progressMap, sm2DueMap: prefs.sm2DueMap, readingSeconds: prefs.readingSeconds, listeningSeconds: prefs.listeningSeconds };
        localStorage.setItem(PREFS_KEY, JSON.stringify({ ...defaultPrefs, ...safeKeep }));
      } catch {}
      location.reload();
    });
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
      try {
        const regs = await navigator.serviceWorker.getRegistrations();
        let had = false;
        for (const r of regs) { await r.unregister(); had = true; }
        if ('caches' in window) { const ks = await caches.keys(); for (const k of ks) { await caches.delete(k); had = true; } }
        if (had && !sessionStorage.getItem('mizan_v75_reloaded')) { sessionStorage.setItem('mizan_v75_reloaded', '1'); location.reload(); }
      } catch {}
    });
  }

  async function boot() {
    try {
      if (window.GoldIcons) window.GoldIcons.hydrateIcons(document);
      const sharedUiCtx = {
        setPrefs: (nextP) => { prefs = nextP; },
        getHistory: () => readHistory,
        getBookmarks: () => bookmarksList,
        getBuiltInBooks,
        renderAcademicListWithBatch,
        renderPersonalShortcuts,
        renderVisualIntelPanel,
        mergeRestoredPrefs,
        switchLibrarySubTab,
        getPrefs: () => prefs,
        savePrefs,
        getSaved: () => savedArticles,
        getExcerpts: () => excerptsList,
        getBuiltInEssays,
        showToast,
        openCustomDialog,
        reloadVault,
        saveOffline,
        switchTab,
        runShortcutById,
        applyTypographyFast,
        renderLookGrids,
        recordSearchQuery,
        renderSkeletons,
        mountProgressiveList,
        downloadFullBookForOffline,
        openFullBookChapters,
        extractFreeFlashcards
      };
      if (window.GoldUIStudio) window.GoldUIStudio.init(sharedUiCtx);
      if (window.GoldUILibrary) window.GoldUILibrary.init(sharedUiCtx);
      if (window.GoldUISearch) window.GoldUISearch.init(sharedUiCtx);
      if (window.GoldUISections) window.GoldUISections.init(sharedUiCtx);
      if (window.GoldUISettings) window.GoldUISettings.init(sharedUiCtx);
      if (window.GoldHealth) window.GoldHealth.installGlobalTraps();
      bindAllEvents();
      applyLook();
      if (window.GoldStudio) {
        window.GoldStudio.applyStudioToDom();
        window.GoldStudio.init3DTiltDelegation();
        window.GoldStudio.initSwipeTabNavigation(() => lastTabIdx, (idx, dir) => switchTab(TAB_ORDER[idx], dir));
      }
      renderStudioAndExperienceForms();
      if (window.GoldExperience) {
        window.GoldExperience.consumeLaunchRoute().then((rt) => { if (rt) setTimeout(() => handleDeepLinkRoute(rt), 200); }).catch(() => {});
      }
      if (PinLock && PinLock.isEnabled()) document.getElementById('pinLockOverlay').classList.remove('hidden');

      window.GoldAudio.init({
        onStateChange: (st) => { if (window.GoldReader) window.GoldReader.updateAudioUI(st); },
        onWordActive: (p) => { if (window.GoldReader) window.GoldReader.onWordActive(p); },
        onListenTick: (sec) => { prefs.listeningSeconds = (Number(prefs.listeningSeconds) || 0) + Number(sec || 0); savePrefs(); renderLibraryVault(); },
        onFinishAll: () => {
          const nxt = window.GoldAudio.popNextFromPodcastQueue();
          if (nxt && window.GoldReader) { renderLibraryVault(); window.GoldReader.open(nxt); setTimeout(() => { const p = document.getElementById('rdrListenBtn'); if (p) p.click(); }, 300); }
        },
        onToast: showToast
      });

      window.GoldReader.init({
        showToast,
        saveOffline,
        isSaved: (id) => savedArticles.some((a) => a.id === id),
        getScroll: (id) => (prefs.scrollPositions && prefs.scrollPositions[id]) || 0,
        saveScroll: (id, y) => { prefs.scrollPositions[id] = y; savePrefs(); },
        getNote: (id) => (prefs.personalNotes && prefs.personalNotes[id]) || '',
        saveNote: async (id, txt) => { if (txt) prefs.personalNotes[id] = txt; else delete prefs.personalNotes[id]; savePrefs(); window.GoldSyncOffline.markLocalChange(); },
        addReadingSeconds: (s) => { prefs.readingSeconds = (Number(prefs.readingSeconds) || 0) + Number(s || 0); savePrefs(); renderLibraryVault(); },
        refreshVault: reloadVault,
        saveProgressPct: (id, pct) => {
          prefs.progressMap = prefs.progressMap || {};
          if ((prefs.progressMap[id] || 0) < pct) {
            prefs.progressMap[id] = pct;
            if (pct >= 85 && !prefs.readIds.includes(id)) {
              prefs.readIds.push(id);
              renderSectionsHome();
            }
            savePrefs();
          }
        },
        getAudioWord: (id) => (prefs.lastAudioWords && prefs.lastAudioWords[id]) || 0,
        saveAudioWord: (id, wi) => { prefs.lastAudioWords = prefs.lastAudioWords || {}; prefs.lastAudioWords[id] = wi; savePrefs(); },
        saveExcerpt: async (ex) => { await put(STORES.EXCERPTS, ex); window.GoldSyncOffline.markLocalChange(); await reloadVault(); },
        nudgeFont: (d) => { prefs.fontSize = Math.max(14, Math.min(25, (prefs.fontSize || 18) + d)); savePrefs(); applyTypographyFast(); showToast(`حجم الخط: ${prefs.fontSize}px`, 'info'); },
        openAiSettings: () => {
          switchTab('settings');
          document.querySelectorAll('#settingsTabs .seg-tab').forEach((x) => x.classList.toggle('active', x.dataset.set === 'ai'));
          document.querySelectorAll('#tab-settings > .sub-view').forEach((v) => v.classList.remove('active'));
          document.getElementById('set-ai').classList.add('active');
        },
        confirmAction: (title, message) => openCustomDialog({ title, message, okLabel: 'تأكيد', danger: true }),
        getAllMaterials: getAllLocalMaterials,
        askBookmarkLabel: (defVal) => openCustomDialog({ title: 'حفظ إشارة مرجعية', message: 'يمكنك تسمية الإشارة للرجوع إليها بسهولة:', inputs: [{ placeholder: 'عنوان الإشارة...', value: defVal }], okLabel: 'حفظ الإشارة ✓' }),
        onArticleOpened: async (art) => {
          prefs.progressMap = prefs.progressMap || {};
          if (!prefs.progressMap[art.id]) { prefs.progressMap[art.id] = 5; savePrefs(); }
          const isStoredLocally = getAllLocalMaterials().some((x) => x.id === art.id);
          const leanArt = isStoredLocally
            ? { id: art.id, title: art.title, category: art.category || '', _refOnly: true }
            : { ...art, body: String(art.body || '').slice(0, 8000) };
          await put(STORES.HISTORY, { id: art.id, title: art.title, article: leanArt, updatedAt: Date.now() }).catch(() => {});
          readHistory = (await getAll(STORES.HISTORY).catch(() => [])).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 40);
          renderSectionsHome();
        }
      });

      try {
        const capApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
        if (capApp && typeof capApp.addListener === 'function') {
          capApp.addListener('backButton', ({ canGoBack }) => {
            if (handleHardwareBack()) return;
            if (canGoBack) window.history.back();
            else capApp.exitApp();
          });
        }
      } catch {}

      if (window.GoldQuizArena) window.GoldQuizArena.mount(document.getElementById('quizArenaHost'), showToast);
      renderEncyclopediaTree();
      if (window.GoldUniversity) {
        const pBox = document.getElementById('learningPathsBox');
        const c18Box = document.getElementById('cats18ChipsBox');
          if (c18Box) {
            c18Box.innerHTML = window.GoldUniversity.ACCOUNTING_CATEGORIES_18.map((c) => `<button type="button" class="f-chip cat18-btn" data-catname="${escapeHtml(c.name)}">${escapeHtml(c.name)}</button>`).join('');
            c18Box.querySelectorAll('.cat18-btn').forEach((cb) => cb.addEventListener('click', () => {
              switchLibrarySubTab('refs');
              const li = document.getElementById('libFilterInp');
              if (li) { li.value = cb.dataset.catname; li.dispatchEvent(new Event('input', { bubbles: true })); }
              const savedList = document.getElementById('libSavedList');
              if (savedList) savedList.scrollIntoView({ behavior: 'smooth', block: 'start' });
              showToast(`تصفية المكتبة حسب: ${cb.dataset.catname}`, 'info');
            }));
          }
          if (pBox) {
          pBox.innerHTML = window.GoldUniversity.LEARNING_PATHS.map((p) => `<div class="mt-card"><strong style="display:block; font-size:0.86rem; color:var(--accent-ink);">${escapeHtml(p.title)}</strong><p class="muted-sm" style="margin:4px 0;">${escapeHtml(p.desc)}</p><ul style="margin:4px 16px 0; font-size:0.74rem; color:var(--muted);">${p.goals.map((g) => `<li>${escapeHtml(g)}</li>`).join('')}</ul></div>`).join('');
        }
      }
      if (window.GoldBinaryDownloader) {
        const dBox = document.getElementById('downloadManagerList');
        if (dBox) dBox.innerHTML = window.GoldBinaryDownloader.renderDownloadManagerHtml();
      }

      renderSectionsHome();
      renderLibraryVault();
      renderUnifiedGlossary();
      populateGeminiModels();
      const vSel = document.getElementById('voiceSel');
      const vs = window.GoldAudio.getAvailableVoices();
      const sUri = localStorage.getItem('mizan_v51_voice_uri') || '';
      vSel.innerHTML = '<option value="">الصوت العربي الافتراضي</option>' + vs.map((v) => `<option value="${escapeHtml(v.uri)}" ${v.uri === sUri ? 'selected' : ''}>${escapeHtml(v.name)}</option>`).join('');
      renderSettingsForms();

      window.GoldSyncOffline.init(updateConnectivityBadge, runSmartTwoWaySync);
      await migrateFromOlderVersions().catch(() => {});
      await reloadVault().catch(() => {});
      await renderVaultHistoryAndHealth().catch(() => {});
      await renderTrashVault().catch(() => {});
      renderSearchHistoryChips();
      renderProviderEvidenceList();
      window.GoldProtocol.loadResumableSession().then((s) => {
        if (s && s.query && s.stoppedReason && s.stoppedReason !== 'completed') {
          const rb = document.getElementById('resumeSearchBtn');
          if (rb) { rb.classList.remove('hidden'); rb.textContent = `↩ استئناف: ${s.query.slice(0, 24)}`; }
        }
      }).catch(() => {});
      try {
        const lastVer = localStorage.getItem('mizan_last_boot_ver') || '';
        if (lastVer && lastVer !== '84.0' && window.GoldVault && window.GoldCore.isFeatureEnabled('autoPreUpgradeCheckpoint')) {
          window.GoldVault.createLocalCheckpoint({ reason: `لقطة أمان تلقائية عند الترقية (${lastVer} ← 84.0)`, prefs, savedArticles, bookmarksList, excerptsList }).catch(() => {});
        }
        localStorage.setItem('mizan_last_boot_ver', '84.0');
      } catch {}
      if (typeof window.__mizanMarkBootOk === 'function') window.__mizanMarkBootOk();
      const bootMs = window.GoldHealth ? window.GoldHealth.markBootComplete() : 0;
      const perfEl = document.getElementById('diagPerfLine');
      if (perfEl) perfEl.textContent = `⚡ زمن الإقلاع: ${bootMs}ms • الأخطاء المسجلة: ${window.GoldHealth.loadErrors().length}`;
      window.GoldVault.maybeRunScheduledAutoCheckpoint(() => ({ prefs, savedArticles, bookmarksList, excerptsList })).then((created) => {
        if (created) renderVaultHistoryAndHealth().catch(() => {});
      }).catch(() => {});
    } catch (err) {
      document.getElementById('bootErrorText').textContent = String(err && err.message ? err.message : err);
      document.getElementById('bootErrorFallback').classList.remove('hidden');
    }
  }


  // #95 قفل تلقائي بعد الخمول عند تفعيل PIN (V85.0)
  let __mizanLastAct = Date.now();
  ['pointerdown', 'keydown', 'scroll'].forEach((ev) => {
    document.addEventListener(ev, () => { __mizanLastAct = Date.now(); }, { passive: true });
  });
  setInterval(() => {
    try {
      const ov = document.getElementById('pinLockOverlay');
      if (ov && ov.classList.contains('hidden') && PinLock && PinLock.isEnabled && PinLock.isEnabled()) {
        if (Date.now() - __mizanLastAct > 15 * 60 * 1000) ov.classList.remove('hidden');
      }
    } catch {}
  }, 60000);

  boot();
})();
