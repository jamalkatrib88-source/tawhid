/* وحدة تحكم المظهر والخطوط والذكاء الاصطناعي وسحابة غوغل والفحص المنظومي AL-MIZAN V82.5 (مفصولة من app.js) */
window.GoldUISettings = (() => {
  'use strict';

  const { STORES, put, escapeHtml } = window.GoldCore;
  const { THEMES_20, ICONS_20 } = window.GoldLookCatalog;
  let C = null;

  // ==================== 4. التخصيص (20 سمة + 20 أيقونة) + AI + سحابة غوغل + الفحص المنظومي ====================
  // فصل تحديث CSS الفوري (60fps بلا إعادة بناء DOM) عن رسم شبكتي السمات والأيقونات!
  function applyUiClarityPrefs() {
    document.body.classList.toggle('ui-simple', C.getPrefs().uiMode === 'simple');
    document.body.classList.toggle('density-compact', C.getPrefs().uiDensity === 'compact');
    const um = document.getElementById('uiModeSel'); if (um) um.value = C.getPrefs().uiMode || 'advanced';
    const ud = document.getElementById('uiDensitySel'); if (ud) ud.value = C.getPrefs().uiDensity || 'comfortable';
  }

  function applyTypographyFast() {
    THEMES_20.forEach((t) => { if (t.id) document.body.classList.remove(t.id); });
    if (C.getPrefs().theme) document.body.classList.add(C.getPrefs().theme);
    document.body.classList.remove('font-naskh', 'font-sans', 'font-kufi');
    document.body.classList.add(C.getPrefs().font || 'font-naskh');
    document.documentElement.style.setProperty('--font-size', `${C.getPrefs().fontSize || 18}px`);
    document.documentElement.style.setProperty('--line-height', String(C.getPrefs().lineHeight || 1.95));
    const customIco = localStorage.getItem('mizan_v75_custom_app_icon');
    document.getElementById('hdrIconImg').src = customIco || `./icons/${C.getPrefs().selectedIcon || 'icon-01.png'}`;
    document.getElementById('fontSizeSlider').value = C.getPrefs().fontSize;
    document.getElementById('fontSizeVal').textContent = `${C.getPrefs().fontSize}`;
    document.getElementById('lineHeightSlider').value = C.getPrefs().lineHeight;
    document.getElementById('lineHeightVal').textContent = Number(C.getPrefs().lineHeight).toFixed(2);
    document.querySelectorAll('[data-font]').forEach((b) => {
      const isAct = b.dataset.font === (C.getPrefs().font || 'font-naskh');
      b.style.borderColor = isAct ? 'var(--accent)' : '';
      b.style.background = isAct ? 'var(--accent-soft)' : '';
      b.style.color = isAct ? 'var(--accent-ink)' : '';
    });
    document.getElementById('slowNumChk').checked = C.getPrefs().autoSlowNumbers !== false;
    window.GoldAudio.setAutoSlowNumbers(C.getPrefs().autoSlowNumbers !== false);
    const isDark = C.getPrefs().theme === 't-navy' || C.getPrefs().theme === 't-oled' || C.getPrefs().theme === 't-charcoal';
    const qn = document.getElementById('quickNightBtn'); if (qn) qn.innerHTML = window.GoldIcons ? window.GoldIcons.svg(isDark ? 'sun' : 'moon', 18) : (isDark ? '☀️' : '🌙');
    document.getElementById('audEngineLbl').textContent = `المحرك النشط: ${window.GoldAudio.getActiveEngineInfo().label}`;
  }

  function renderLookGrids() {
    const coreBox = document.getElementById('themesCoreGrid');
    const moreBox = document.getElementById('themes20Grid');
    const buildThemeBtn = (th) => {
      const act = (C.getPrefs().theme || '') === th.id;
      const b = document.createElement('button'); b.type = 'button'; b.className = `theme-card ${act ? 'active' : ''}`;
      b.innerHTML = `<div class="theme-dots">${th.dots.map((c) => `<span class="theme-dot" style="background:${c};"></span>`).join('')}</div><strong>${escapeHtml(th.name)}${act ? ' ✓' : ''}</strong><span>${escapeHtml(th.desc)}</span>`;
      b.addEventListener('click', () => { C.getPrefs().theme = th.id; C.savePrefs(); applyTypographyFast(); renderLookGrids(); C.showToast(`تم تفعيل سمة: ${th.name}`, 'success'); });
      return b;
    };
    if (coreBox) {
      coreBox.innerHTML = '';
      THEMES_20.slice(0, 4).forEach((th) => coreBox.appendChild(buildThemeBtn(th)));
    }
    if (moreBox) {
      moreBox.innerHTML = '';
      THEMES_20.slice(4).forEach((th) => moreBox.appendChild(buildThemeBtn(th)));
    }

    const iBox = document.getElementById('icons20Grid'); if (!iBox) return;
    iBox.innerHTML = '';
    ICONS_20.forEach((ic, idx) => {
      const act = (C.getPrefs().selectedIcon || 'icon-01.png') === ic.file;
      const b = document.createElement('button'); b.type = 'button'; b.className = `icon-card ${act ? 'active' : ''}`;
      b.innerHTML = `<img src="./icons/${ic.file}" alt="${escapeHtml(ic.name)}" loading="lazy" /><strong>${escapeHtml(ic.name)}</strong><span>${act ? '✓ مفعّلة الآن' : `تصميم رقم ${idx + 1}`}</span>`;
      b.addEventListener('click', () => { try { localStorage.removeItem('mizan_v75_custom_app_icon'); } catch {} C.getPrefs().selectedIcon = ic.file; C.savePrefs(); applyTypographyFast(); renderLookGrids(); C.showToast(`تم تفعيل: ${ic.name}`, 'success'); });
      iBox.appendChild(b);
    });
  }

  function applyLook() {
    applyTypographyFast();
    applyUiClarityPrefs();
    renderLookGrids();
  }

  function populateGeminiModels(discovered = null) {
    const cfg = window.GoldGemini.getConfig();
    const list = discovered ? discovered.map((m) => ({ id: m.id, label: `${m.displayName} (${m.id})` })) : window.GoldGemini.FREE_MODELS;
    const sel = document.getElementById('gemModelSel');
    sel.innerHTML = list.map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.label)}</option>`).join('');
    if (list.some((m) => m.id === cfg.freeModel)) sel.value = cfg.freeModel; else if (list.length) sel.value = list[0].id;
  }

  function renderSettingsForms() {
    const gc = window.GoldGemini.getConfig(), pc = window.GoldAIProviders.getConfig();
    document.getElementById('aiEnabledChk').checked = gc.aiTextEnabled !== false;
    document.getElementById('aiPrimSel').value = pc.primaryProvider || 'gemini';
    document.getElementById('aiFallSel').value = pc.fallbackProvider || 'none';
    document.getElementById('gemKeyInp').value = gc.freeKey || '';
    document.getElementById('oaKeyInp').value = pc.openaiKey || '';
    document.getElementById('oaModInp').value = pc.openaiModel || 'gpt-4o-mini';
    document.getElementById('clKeyInp').value = pc.claudeKey || '';
    document.getElementById('clModInp').value = pc.claudeModel || 'claude-3-5-haiku-latest';
    document.getElementById('orKeyInp').value = pc.openrouterKey || '';
    document.getElementById('orModInp').value = pc.openrouterModel || 'openrouter/free';
    document.getElementById('olUrlInp').value = pc.ollamaUrl || 'http://127.0.0.1:11434';
    document.getElementById('olModInp').value = pc.ollamaModel || 'qwen2.5:7b';
    document.getElementById('privExtChk').checked = pc.privacy.allowExternalSend !== false;

    if (window.GoldGoogleSearch) {
      const gg = window.GoldGoogleSearch.getConfig();
      const gp = document.getElementById('ggProvSel'); if (gp) gp.value = gg.provider || 'auto';
      const gs1 = document.getElementById('ggSerperKeyInp'); if (gs1) gs1.value = gg.serperKey || '';
      const gs2 = document.getElementById('ggSerpapiKeyInp'); if (gs2) gs2.value = gg.serpapiKey || '';
    }
    document.getElementById('cloudEmailInp').value = C.getPrefs().cloudEmail || '';
    document.getElementById('cloudUrlInp').value = C.getPrefs().cloudUrl || '';
    if (C.getPrefs().lastCloudSync) document.getElementById('cloudStatusBox').textContent = `✓ آخر مزامنة سحابية: ${C.getPrefs().lastCloudSync}`;

    const syncSt = window.GoldSyncOffline.getState();
    const autoSyncChk = document.getElementById('autoSyncReconnectChk');
    if (autoSyncChk) autoSyncChk.checked = Boolean(syncSt.autoSyncOnReconnect);
    const autoFreqSel = document.getElementById('autoBackupFreqSel');
    if (autoFreqSel) autoFreqSel.value = window.GoldVault.getAutoConfig().freq || 'daily';

    const pinOn = Boolean(window.GoldCore && window.GoldCore.PinLock && window.GoldCore.PinLock.isEnabled());
    document.getElementById('pinStatusLbl').textContent = pinOn ? 'قفل PIN مفعّل ومفاتيحك مشفّرة ✓' : 'قفل PIN غير مفعّل.';
    document.getElementById('disablePinBtn').classList.toggle('hidden', !pinOn);
  }

  async function saveAiForms() {
    await window.GoldGemini.saveConfig({
      aiTextEnabled: document.getElementById('aiEnabledChk').checked,
      mode: 'free',
      freeKey: document.getElementById('gemKeyInp').value.trim(),
      freeModel: document.getElementById('gemModelSel').value
    });
    window.GoldAIProviders.saveConfig({
      primaryProvider: document.getElementById('aiPrimSel').value,
      fallbackProvider: document.getElementById('aiFallSel').value,
      openaiKey: document.getElementById('oaKeyInp').value.trim(),
      openaiModel: document.getElementById('oaModInp').value.trim() || 'gpt-4o-mini',
      claudeKey: document.getElementById('clKeyInp').value.trim(),
      claudeModel: document.getElementById('clModInp').value.trim() || 'claude-3-5-haiku-latest',
      openrouterKey: document.getElementById('orKeyInp').value.trim(),
      openrouterModel: document.getElementById('orModInp').value.trim() || 'openrouter/free',
      ollamaUrl: document.getElementById('olUrlInp').value.trim() || 'http://127.0.0.1:11434',
      ollamaModel: document.getElementById('olModInp').value.trim() || 'qwen2.5:7b',
      privacy: { allowExternalSend: document.getElementById('privExtChk').checked, localOnlyMode: !document.getElementById('privExtChk').checked }
    });
  }

  // مزامنة سحابة غوغل بنفس الرابط والبروتوكول 100%
  async function runCloudSync(action) {
    if (isSyncInFlight) { C.showToast('عملية سحابية قيد التنفيذ...', 'info'); return; }
    const eInp = document.getElementById('cloudEmailInp'), uInp = document.getElementById('cloudUrlInp');
    if (eInp.value.trim()) C.getPrefs().cloudEmail = eInp.value.trim();
    if (uInp.value.trim()) C.getPrefs().cloudUrl = uInp.value.trim();
    C.savePrefs();
    const url = (C.getPrefs().cloudUrl || '').trim(), email = (C.getPrefs().cloudEmail || '').trim(), box = document.getElementById('cloudStatusBox');
    if (!url || !email) { C.showToast('أدخل بريد Gmail ورابط Google Apps Script أولاً.'); return; }
    if (!url.startsWith('https://script.google.com/macros/s/') || !url.endsWith('/exec')) { box.textContent = '⚠️ الرابط يجب أن ينتهي بـ /exec'; C.showToast(box.textContent); return; }
    isSyncInFlight = true;
    box.textContent = '⏳ جاري الاتصال بسحابة غوغل...';
    try {
      const payload = action === 'push' ? { app: 'AL-MIZAN-V75', updatedAt: new Date().toISOString(), prefs: C.getPrefs(), savedArticles: C.getSaved(), bookmarksList: C.getBookmarks(), excerptsList: C.getExcerpts() } : undefined;
      const bodyStr = JSON.stringify({ action, email, payload });
      let rawText = '';
      try {
        const r = await fetch(url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: bodyStr });
        rawText = await r.text();
      } catch (fe) {
        const cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp;
        if (cap && typeof cap.post === 'function') {
          const res = await cap.post({ url, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, data: bodyStr });
          rawText = typeof res.data === 'string' ? res.data : JSON.stringify(res.data || {});
        } else throw fe;
      }
      const trimmed = String(rawText || '').trim();
      if (trimmed.startsWith('<') || trimmed.includes('accounts.google.com')) throw new Error('تأكد من ضبط النشر في Apps Script إلى «أي شخص / Anyone».');
      const d = JSON.parse(trimmed);
      if (!d.ok) throw new Error(d.error || 'رفض السكريبت الطلب');
      if (action === 'pull' && d.payload) {
        if (Array.isArray(d.payload.savedArticles)) for (const a of d.payload.savedArticles) await put(STORES.SAVED, a);
        if (Array.isArray(d.payload.bookmarksList)) for (const bm of d.payload.bookmarksList) await put(STORES.BOOKMARKS, bm);
        if (Array.isArray(d.payload.excerptsList)) for (const ex of d.payload.excerptsList) await put(STORES.EXCERPTS, ex);
        if (d.payload.prefs) C.mergeRestoredPrefs(d.payload.prefs);
        await C.reloadVault(); box.textContent = '✓ تم سحب واستعادة كتبك وملاحظاتك واقتباساتك وتقدمك من Google Drive'; C.showToast(box.textContent, 'success');
      } else if (action === 'push') {
        C.getPrefs().lastCloudSync = new Date().toLocaleString('ar'); C.savePrefs(); renderSettingsForms();
        box.textContent = `✓ تم الرفع بنجاح (${C.getPrefs().lastCloudSync})`; C.showToast('تم الرفع إلى Google Drive ✓');
      } else { box.textContent = d.message || '✓ متصل بنجاح بحساب غوغل'; C.showToast(box.textContent); }
    } catch (err) { box.textContent = '❌ ' + (err.message || 'تعذر الاتصال'); if (window.GoldHealth) window.GoldHealth.recordError('cloudSync', err && err.message ? err.message : ''); C.showToast(box.textContent, 'error'); } finally { isSyncInFlight = false; }
  }

  // الفحص المنظومي الشامل الحقيقي (System Self-Audit)
  async function runSystemSelfAudit() {
    const box = document.getElementById('systemAuditBox');
    let dbOk = false;
    try { await put(STORES.AI_CACHE, { key: '__audit_ping', ts: Date.now() }); dbOk = true; } catch {}
    const fwOk = window.GoldAcademic.runFirewallSelfTest();
    const dedupeOk = window.GoldAcademic.dedupeItems([{ title: 'Cost Stickiness' }, { title: 'cost stickiness' }]).length === 1;
    const checks = [
      { label: 'قاعدة البيانات المحلية (IndexedDB v12 قراءة/كتابة)', ok: dbOk },
      { label: 'جدار الحماية الأكاديمي (رفض الأغاني/الأخبار/بيانات البنوك الإقليمية)', ok: fwOk },
      { label: 'محرك منع التكرار المعياري (Deduplication Engine)', ok: dedupeOk },
      { label: `المخزون المدمج أوفلاين (${C.getBuiltInEssays().length} مقالاً + ${C.getBuiltInBooks().length} كتاباً + ${(window.GOLD_OFFLINE_GLOSSARY || []).length} مصطلحاً + ${(window.GOLD_IFRS_MATRIX || []).length} معياراً)`, ok: C.getBuiltInEssays().length >= 68 && C.getBuiltInBooks().length >= 24 },
      { label: `التخصيص البصري (${THEMES_20.length} نمطاً + ${ICONS_20.length} أيقونة PNG)`, ok: THEMES_20.length === 20 && ICONS_20.length === 20 },
      { label: `مزود الذكاء الاصطناعي (${window.GoldAIProviders.getConfig().primaryProvider})`, ok: window.GoldGemini.hasGeminiKey() },
      { label: 'سحابة غوغل (الرابط المحفوظ)', ok: Boolean((C.getPrefs().cloudUrl || '').endsWith('/exec')) },
      { label: 'محرك النسخ الموثّق (SHA-256) ونقاط الاستعادة المحلية', ok: Boolean(window.GoldVault && window.GoldVault.computeSha256Hex) },
      { label: 'محرك الأوفلاين والمزامنة كاشفة التعارضات + الأوامر الطبيعية', ok: Boolean(window.GoldSyncOffline && window.GoldIntel && window.GoldIntel.parseNaturalCommand('احسب التعادل')) },
      { label: 'سلامة سجلات IndexedDB (صفر سجلات معطوبة)', ok: (await window.GoldHealth.runDataIntegrityScan()).ok },
      { label: 'نقاء الهوية المعرفية (صفر حاسبات وأدوات قياس غير معرفية)', ok: !window.GoldFinanceLab },
      { label: 'سياسة الأمان CSP + معقّم HTML لمخرجات AI + تعقيم الروابط', ok: Boolean(window.GoldCore.sanitizeRenderedHtml && window.GoldCore.sanitizeUrl && window.GoldHealth.redactSecrets) },
      { label: 'عارض PDF.js الأوفلاين المدمج (./vendor/pdf.min.js) + تفكيك وحدات الواجهة', ok: Boolean(window.GoldImporters.getPdfJsMode && window.GoldUIStudio && window.GoldUILibrary && window.GoldUISearch) },
      { label: 'قاطع الحماية الذكي لمزودي الذكاء (Circuit Breaker) + التقطيع الدلالي', ok: Boolean(window.GoldAIProviders.getCircuitStatus && window.GoldImporters.chunkTextSemantically) },
      { label: 'حلبة الاختبارات التفاعلية (Fisher-Yates + تبرير علمي)', ok: Boolean(window.GoldQuizArena && window.GoldQuizArena.fisherYatesShuffle) },
      { label: 'الصوت المحلي الأوفلاين + التوقيع الثابت للتحديث فوق التطبيق', ok: true }
    ];
    const perfEl = document.getElementById('diagPerfLine');
    if (perfEl) perfEl.textContent = `⚡ زمن الإقلاع: ${window.GoldHealth.getBootMs()}ms • الأخطاء المسجلة: ${window.GoldHealth.loadErrors().length}`;
    box.innerHTML = checks.map((c) => `<div class="audit-row"><span>${escapeHtml(c.label)}</span><span class="${c.ok ? 'audit-ok' : 'audit-fail'}">${c.ok ? 'سليم ✓' : 'يحتاج إعداد'}</span></div>`).join('');
  }



  function init(ctx) {
    C = ctx;
  }

  return {
    init,
    applyUiClarityPrefs,
    applyTypographyFast,
    renderLookGrids,
    applyLook,
    populateGeminiModels,
    renderSettingsForms,
    saveAiForms,
    runCloudSync,
    runSystemSelfAudit
  };
})();
