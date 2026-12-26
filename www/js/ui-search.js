/* وحدة تحكم البحث العملاق (15 محركاً + جوجل + التصنيف + التحميل الجماعي + المعجم) AL-MIZAN V81.0 */
window.GoldUISearch = (() => {
  'use strict';

  const { STORES, put, normalizeArabic, escapeHtml, smartClip, wrapBiDiHtml, downloadFile, renderEditorialMarkdown } = window.GoldCore;
  let C = null;
  let acadSearchQ = '', acadSearchPage = 1, acadSearchItems = [], searchCatFilter = 'all';

  function readSearchBudgetFromUI() {
    return {
      maxProviders: Math.max(1, Math.min(6, Number(document.getElementById('budMaxProvInp').value) || 5)),
      maxPagesPerQuery: Math.max(1, Math.min(3, Number(document.getElementById('budMaxPagesInp').value) || 2)),
      providerTimeoutMs: Math.max(4000, Math.min(25000, (Number(document.getElementById('budTimeoutInp').value) || 11) * 1000)),
      maxRecords: Math.max(15, Math.min(150, Number(document.getElementById('budMaxRecsInp').value) || 60)),
      concurrency: 3,
      maxDurationMs: 32000
    };
  }

  function renderProviderEvidenceList() {
    const box = document.getElementById('providerEvidenceList');
    if (!box || !window.GoldProtocol) return;
    const list = window.GoldProtocol.loadProviderEvidence();
    box.innerHTML = '';
    list.forEach((p) => {
      const stCls = p.status === 'operational' ? 'ar-ok' : (p.status === 'untested' ? '' : 'ar-no');
      const stLbl = { operational: `✓ متصل (${p.httpStatus} • ${p.latencyMs}ms)`, rate_limited: 'حد معدل (429)', degraded: `خلل (HTTP ${p.httpStatus})`, unreachable: 'غير متاح', untested: 'لم يُختبر بعد' }[p.status] || p.status;
      const row = document.createElement('div'); row.className = 'prov-status-row';
      row.innerHTML = `
        <div class="row-between">
          <strong>${escapeHtml(p.name)}</strong>
          <span class="dim-chip ${stCls}">${escapeHtml(stLbl)}</span>
        </div>
        <div class="muted-sm">التكامل: ${escapeHtml(p.integrationMethod)} • الترقيم: ${p.paginationSupport ? 'مدعوم ✓' : 'لا'} • المصادقة: ${escapeHtml(p.authRequired)}</div>
        <div class="muted-sm">القيود: ${escapeHtml(p.accessRestrictions)}</div>
        <div class="row-between">
          <span class="muted-sm">${p.lastSuccessAt ? `آخر نجاح: ${new Date(p.lastSuccessAt).toLocaleTimeString('ar')}` : (p.requestExecuted ? `آخر محاولة فاشلة: ${escapeHtml(p.lastError)}` : 'لم يُنفذ طلب فعلي بعد')}</span>
          <button type="button" class="btn-secondary btn-xs probe-one-btn">فحص</button>
        </div>`;
      row.querySelector('.probe-one-btn').addEventListener('click', async (e) => {
        e.target.disabled = true; e.target.textContent = 'فحص...';
        await window.GoldAcademic.probeProvider(p.id);
        renderMegaEnginesChecklist();
      renderProviderEvidenceList();
      });
      box.appendChild(row);
    });
  }

  function renderMegaEnginesChecklist() {
    const box = document.getElementById('megaEnginesChecklist');
    if (!box || !window.GoldMegaEngines) return;
    box.innerHTML = '';
    const savedOn = Array.isArray(C.getPrefs().enabledMegaEngines) && C.getPrefs().enabledMegaEngines.length
      ? new Set(C.getPrefs().enabledMegaEngines)
      : new Set(window.GoldMegaEngines.ENGINE_CATALOG.map((e) => e.id));

    window.GoldMegaEngines.ENGINE_CATALOG.forEach((eng) => {
      const lbl = document.createElement('label');
      lbl.className = 'chk-row';
      lbl.style.cssText = 'margin:0; padding:6px 8px; font-size:0.72rem;';
      lbl.title = eng.desc;
      lbl.innerHTML = `<span style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(eng.name)}</span><input type="checkbox" class="mega-eng-chk" data-eng="${eng.id}" ${savedOn.has(eng.id) ? 'checked' : ''} />`;
      lbl.querySelector('input').addEventListener('change', () => {
        C.getPrefs().enabledMegaEngines = getSelectedMegaEngines();
        C.savePrefs();
      });
      box.appendChild(lbl);
    });
  }

  function getSelectedMegaEngines() {
    const chks = Array.from(document.querySelectorAll('.mega-eng-chk'));
    if (!chks.length && window.GoldMegaEngines) return window.GoldMegaEngines.ENGINE_CATALOG.map((e) => e.id);
    return chks.filter((c) => c.checked).map((c) => c.dataset.eng);
  }

  function readAdvancedGoogleOpts() {
    const eng = document.getElementById('acadEngineSel').value || 'all';
    const mode = eng === 'google_scholar' ? 'scholar' : (eng === 'google_books' ? 'gbooks' : (eng === 'google_web' ? 'web' : 'all'));
    return {
      engineSelection: eng,
      mode,
      fileType: document.getElementById('ggFileTypeSel').value || 'all',
      domainScope: document.getElementById('ggDomainScopeSel').value || 'all',
      lang: document.getElementById('ggLangSel').value || 'ar',
      timeRange: document.getElementById('ggTimeRangeSel').value || 'all',
      yearFrom: (document.getElementById('ggYearFromInp').value || '').trim(),
      customSite: (document.getElementById('ggCustomSiteInp').value || '').trim(),
      exactPhrase: Boolean(document.getElementById('ggExactPhraseChk').checked),
      inTitle: Boolean(document.getElementById('ggInTitleChk').checked)
    };
  }

  function getRecordCategoryId(rec) {
    if (rec.googleCategory) return rec.googleCategory;
    if (window.GoldGoogleSearch) {
      return window.GoldGoogleSearch.classifyResult(rec.fullTextUrl || rec.url || '', rec.title || '', rec.subtitle || '', rec.isFullBook || rec.isBookCard ? 'book' : (rec.kind === 'paper' ? 'scholar' : '')).id;
    }
    return rec.isFullBook || rec.isBookCard ? 'book' : 'research';
  }

  function renderSearchCategoryChips(allRecords) {
    const box = document.getElementById('searchCatChips');
    if (!box || !window.GoldGoogleSearch) return;
    if (!allRecords || !allRecords.length) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    box.classList.remove('hidden');
    const counts = { all: allRecords.length, pdf: 0, research: 0, book: 0, standards: 0, web: 0 };
    allRecords.forEach((r) => { const cid = getRecordCategoryId(r); counts[cid] = (counts[cid] || 0) + 1; });

    box.innerHTML = '';
    window.GoldGoogleSearch.CATEGORIES.forEach((cat) => {
      if (cat.id !== 'all' && !counts[cat.id]) return;
      const b = document.createElement('button'); b.type = 'button';
      b.className = `f-chip ${searchCatFilter === cat.id ? 'active' : ''}`;
      b.textContent = `${cat.label} (${counts[cat.id] || 0})`;
      b.addEventListener('click', () => {
        searchCatFilter = cat.id;
        renderSearchCategoryChips(allRecords);
        const filtered = cat.id === 'all' ? allRecords : allRecords.filter((r) => getRecordCategoryId(r) === cat.id);
        renderPrecisionResultCards(document.getElementById('acadSearchList'), filtered);
      });
      box.appendChild(b);
    });
  }

  function renderPrecisionResultCards(listEl, records) {
    listEl.innerHTML = '';
    const batchSlot = document.getElementById('acadSearchBatchSlot');
    if (batchSlot) batchSlot.innerHTML = '';

    if (!records || !records.length) {
      listEl.innerHTML = `<div class="empty-state-v67"><div class="es-ico">${window.GoldIcons ? window.GoldIcons.svg('search', 24) : ''}</div><strong>لا توجد نتائج مطابقة لهذا الفلتر</strong><p class="muted-sm">جرّب التبديل إلى «الكل» أو تعديل خيارات البحث المتقدم.</p></div>`;
      return;
    }

    // شريط التحديد والتحميل الجماعي الفوري (يدعم تحديد الكل / PDF فقط / 10 + تحميل أوفلاين + تصدير HTML!)
    const selected = new Set();
    let batchRunning = false, batchCancelled = false, multiOpen = false;
    const cardRefs = new Map();

    if (batchSlot) {
      const topRow = document.createElement('div');
      topRow.style.cssText = 'display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; gap:6px;';
      topRow.innerHTML = `<span class="muted-sm" style="font-weight:700;">المعروض: ${records.length} مصدر</span><button type="button" class="btn-secondary btn-xs sb-toggle">تحديد وتحميل جماعي</button>`;
      batchSlot.appendChild(topRow);

      const bar = document.createElement('div');
      bar.className = 'batch-bar hidden';
      bar.innerHTML = `
        <div class="row-between" style="margin-bottom:7px;">
          <strong style="font-size:0.82rem; color:var(--accent-ink);">التحميل الجماعي للمصادر المحددة</strong>
          <span class="pill sb-cnt">محدد: 0 / ${records.length}</span>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
          <button type="button" class="btn-secondary btn-xs sb-all">تحديد الكل</button>
          <button type="button" class="btn-secondary btn-xs sb-books">تحديد الكتب فقط</button>
          <button type="button" class="btn-secondary btn-xs sb-pdf">تحديد PDF فقط</button>
          <button type="button" class="btn-secondary btn-xs sb-25">تحديد 25</button>
          <button type="button" class="btn-secondary btn-xs sb-clr">إلغاء</button>
        </div>
        <div class="grid-3" style="margin-bottom:6px;">
          <button type="button" class="btn-gold btn-xs sb-go" disabled>تحميل أوفلاين (0)</button>
          <button type="button" class="btn-primary btn-xs sb-exp" disabled>فهرس HTML ↓</button>
          <button type="button" class="btn-secondary btn-xs sb-adm" disabled>روابط ADM ↓</button>
        </div>
        <button type="button" class="btn-secondary btn-xs full-w sb-stop hidden" style="color:var(--danger); margin-bottom:6px;">■ إيقاف التحميل الجماعي</button>
        <div class="sb-prog hidden">
          <div class="prog-track"><div class="prog-fill sb-fill"></div></div>
          <div class="muted-sm sb-txt" style="font-weight:700;"></div>
        </div>`;
      batchSlot.appendChild(bar);

      const tglBtn = topRow.querySelector('.sb-toggle');
      const cntEl = bar.querySelector('.sb-cnt'), goBtn = bar.querySelector('.sb-go'), expBtn = bar.querySelector('.sb-exp'), admBtn = bar.querySelector('.sb-adm');
      const stopBtn = bar.querySelector('.sb-stop'), progWrap = bar.querySelector('.sb-prog'), fillEl = bar.querySelector('.sb-fill'), txtEl = bar.querySelector('.sb-txt');

      const syncBatchBar = () => {
        cntEl.textContent = `محدد: ${selected.size} / ${records.length}`;
        goBtn.textContent = batchRunning ? 'جاري التحميل...' : `تحميل المحدد أوفلاين (${selected.size})`;
        goBtn.disabled = batchRunning || selected.size === 0;
        expBtn.disabled = batchRunning || selected.size === 0;
        if (admBtn) admBtn.disabled = batchRunning || selected.size === 0;
      };

      tglBtn.addEventListener('click', () => {
        multiOpen = !multiOpen;
        bar.classList.toggle('hidden', !multiOpen);
        tglBtn.textContent = multiOpen ? '✕ إغلاق التحديد' : 'تحديد وتحميل جماعي';
        cardRefs.forEach((ref) => { if (ref.chkWrap) ref.chkWrap.classList.toggle('hidden', !multiOpen); });
      });

      const pickSubset = (predicate, limit = 9999) => {
        if (batchRunning) return;
        let added = 0;
        records.forEach((r, i) => {
          if (added >= limit) return;
          if (!predicate(r)) return;
          selected.add(i);
          const ref = cardRefs.get(i);
          if (ref && ref.chk) { ref.chk.checked = true; ref.card.style.borderColor = 'var(--accent)'; }
          added++;
        });
        syncBatchBar();
      };

      bar.querySelector('.sb-all').addEventListener('click', () => pickSubset(() => true, 9999));
      bar.querySelector('.sb-pdf').addEventListener('click', () => pickSubset((r) => getRecordCategoryId(r) === 'pdf', 9999));
      bar.querySelector('.sb-books').addEventListener('click', () => pickSubset((r) => getRecordCategoryId(r) === 'book' || r.isFullBook || r.isBookCard, 9999));
      bar.querySelector('.sb-25').addEventListener('click', () => pickSubset(() => true, 25));
      admBtn.addEventListener('click', () => {
        const urls = Array.from(selected).sort((a, b) => a - b).map((i) => records[i] && (records[i].fullTextUrl || records[i].url)).filter(Boolean);
        if (!urls.length) { C.showToast('لا توجد روابط مباشرة في العناصر المحددة.', 'warning'); return; }
        downloadFile(urls.join('\n'), `al-mizan-download-links-${new Date().toISOString().slice(0, 10)}.txt`, 'text/plain;charset=utf-8');
        C.showToast(`تم تصدير ${urls.length} رابطاً جاهزاً للتحميل الجماعي (ADM / IDM) ↓`, 'success');
      });
      bar.querySelector('.sb-clr').addEventListener('click', () => {
        if (batchRunning) return;
        selected.clear();
        cardRefs.forEach((ref) => { if (ref.chk) ref.chk.checked = false; ref.card.style.borderColor = ''; });
        syncBatchBar();
      });
      stopBtn.addEventListener('click', () => { batchCancelled = true; });

      expBtn.addEventListener('click', () => {
        const picked = Array.from(selected).sort((a, b) => a - b).map((i) => records[i]).filter(Boolean);
        if (!picked.length) return;
        const rowsHtml = picked.map((r, i) => {
          const apa = window.GoldCore.buildAcademicCitations(r).apa;
          const u = r.fullTextUrl || r.url || '';
          return `<article style="margin-bottom:22px; padding-bottom:16px; border-bottom:1px solid #cbd5e1;"><h3>${i + 1}. ${escapeHtml(r.title)}</h3><p style="color:#475569; font-size:13px;">${escapeHtml(r.sourceLabel || '')} ${r.year ? `• ${r.year}` : ''}</p><p>${escapeHtml(r.subtitle || r.abstract || '')}</p><p style="font-size:12px;"><strong>APA:</strong> ${escapeHtml(apa)}</p>${u ? `<p><a href="${escapeHtml(u)}" target="_blank">${escapeHtml(u)}</a></p>` : ''}</article>`;
        }).join('');
        downloadFile(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>مصادر بحث جوجل — الميزان</title></head><body style="font-family:Tahoma,Arial,sans-serif;max-width:820px;margin:24px auto;padding:14px;line-height:1.85;"><h1>المصادر المجمّعة (${picked.length}) — الميزان المحاسبي</h1>${rowsHtml}</body></html>`, `al-mizan-google-sources-${new Date().toISOString().slice(0, 10)}.html`, 'text/html;charset=utf-8');
        C.showToast(`تم تصدير ${picked.length} مصدراً في ملف HTML منسّق ↓`, 'success');
      });

      goBtn.addEventListener('click', async () => {
        const queue = Array.from(selected).sort((a, b) => a - b);
        if (!queue.length || batchRunning) return;
        batchRunning = true; batchCancelled = false;
        stopBtn.classList.remove('hidden'); progWrap.classList.remove('hidden'); syncBatchBar();
        let done = 0, ok = 0, fail = 0, cur = 0; const total = queue.length;

        async function worker() {
          while (cur < queue.length && !batchCancelled) {
            const idx = queue[cur++];
            const rec = records[idx]; if (!rec) continue;
            const ref = cardRefs.get(idx);
            if (ref && ref.saveBtn) { ref.saveBtn.disabled = true; ref.saveBtn.textContent = 'تحميل...'; }
            try {
              let full = rec;
              if (rec.isFullBook) full = await C.downloadFullBookForOffline(rec);
              else if (window.GoldGoogleSearch && (rec.iaIdentifier || rec.wsPageId || rec.isPdfLink || rec.googleCategory || /^gg-|^gbooks-|^ia-|^doab-|^wb-|^hal-|^arxiv-/.test(String(rec.id || '')))) {
                full = await window.GoldGoogleSearch.downloadSourceRecord(rec, (m) => { if (ref && ref.saveBtn) ref.saveBtn.textContent = m; });
              } else {
                full = await window.GoldAcademic.resolveFullItem(rec);
              }
              await put(STORES.SAVED, full);
              if (!C.getSaved().some((a) => a.id === full.id)) C.getSaved().unshift(full);
              if (ref && ref.saveBtn) ref.saveBtn.textContent = 'محفوظ ✓';
              if (ref && ref.card) ref.card.style.borderColor = 'var(--green)';
              if (ref && ref.chk) { ref.chk.checked = false; }
              selected.delete(idx);
              ok++;
            } catch {
              if (ref && ref.saveBtn) { ref.saveBtn.textContent = 'حفظ ↓'; ref.saveBtn.disabled = false; }
              fail++;
            }
            done++;
            const pct = Math.round((done / total) * 100);
            fillEl.style.width = `${pct}%`;
            txtEl.textContent = `معالجة ${done} من ${total} (${pct}%) • نجح: ${ok}${fail ? ` • تعذر: ${fail}` : ''}`;
          }
        }
        await Promise.all(Array.from({ length: Math.min(2, total) }, () => worker()));
        batchRunning = false; stopBtn.classList.add('hidden');
        window.GoldSyncOffline.markLocalChange('batch_save', `count:${ok}`);
        await C.reloadVault(); syncBatchBar();
        C.showToast(`اكتمل التحميل الجماعي: حُفظ ${ok} مصدراً أوفلاين ✓`, 'success');
      });

      listEl._syncBatchBar = syncBatchBar;
    }

    C.mountProgressiveList(listEl, records, (rec, idx) => {
      const dim = rec.dimensions || {};
      const rel = dim.relevance || { score: 0, label: '—', inclusionReasons: [] };
      const ar = dim.arabicEligibility || { status: 'language_unverified', label: 'غير موثّق', evidence: '' };
      const qual = dim.academicQuality || { label: '—', signals: [] };
      const bib = dim.bibliographicVerification || { label: '—', completenessPct: 0, discrepancyCount: 0 };
      const ft = dim.fullTextAvailability || { label: '—' };
      const dl = dim.downloadPermission || { label: '—' };
      const prov = rec.provenance || { sourceName: rec.sourceLabel || '', retrievedAt: '', sourceLinks: [], discrepancies: [] };

      const catId = getRecordCategoryId(rec);
      const catLbl = (window.GoldGoogleSearch && (window.GoldGoogleSearch.CATEGORIES.find((c) => c.id === catId) || {}).label) || ft.label;
      const arCls = (ar.status === 'arabic_verified' || ar.status === 'arabic_likely' || ar.status === 'arabic_translation') ? 'ar-ok' : (ar.status === 'multilingual' || ar.status === 'language_unverified' ? 'ar-warn' : 'ar-no');
      const isLocalSaved = rec._builtIn || C.getSaved().some((a) => a.id === rec.id);
      const canCiteDiscover = Boolean((rec.referencedWorks && rec.referencedWorks.length) || rec.citedByApiUrl || rec.doi);
      const isChecked = selected.has(idx);

      const card = document.createElement('div'); card.className = 'item-card';
      if (isChecked) card.style.borderColor = 'var(--accent)';
      card.innerHTML = `
        <div class="item-head">
          <div class="sb-chk-wrap ${multiOpen ? '' : 'hidden'}" style="padding-top:3px; flex-shrink:0;"><input type="checkbox" class="sb-chk" ${isChecked ? 'checked' : ''} style="width:20px; height:20px; accent-color:var(--accent);" /></div>
          <div class="item-num">${idx + 1}</div>
          <div class="item-info" style="${ar.status === 'non_arabic' ? 'direction:ltr; text-align:left;' : ''}">
            <h4>${escapeHtml(rec.title)}</h4>
            <div class="dim-strip" style="direction:rtl;">
              <span class="dim-chip ${rel.score >= 60 ? 'rel-hi' : ''}">ملاءمة ${rel.score}%</span>
              <span class="dim-chip ${arCls}">${escapeHtml(ar.label)}</span>
              <span class="dim-chip qual">${escapeHtml(catLbl)}${bib.discrepancyCount ? ' • تعارض' : ''}</span>
            </div>
            ${rec.relatedEditionNote ? `<div class="muted-sm" style="color:var(--accent-ink); font-weight:700; margin-bottom:3px;">${escapeHtml(rec.relatedEditionNote)}</div>` : ''}
            <p>${wrapBiDiHtml(escapeHtml(smartClip(rec.subtitle || rec.abstract || '', 160)))}</p>
          </div>
        </div>
        <div class="prov-drawer hidden">
          <div class="dim-strip" style="margin-bottom:7px;">
            <span class="dim-chip qual">${escapeHtml(qual.label)}${qual.citedByCount ? ` • ${qual.citedByCount} استشهاد` : ''}</span>
            <span class="dim-chip">${escapeHtml(dl.label)}</span>
            <span class="dim-chip">توثيق ${bib.completenessPct}%</span>
            ${bib.discrepancyCount ? `<span class="dim-chip disc-warn">${bib.discrepancyCount} تعارض مصدر</span>` : ''}
          </div>
          <div style="margin-bottom:6px;"><strong>لماذا أُدرجت هذه النتيجة؟</strong><ul style="margin:4px 16px 0;">${(rel.inclusionReasons || []).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul></div>
          <div class="prov-row"><span>المصدر الأصلي وتاريخ الجلب</span><strong>${escapeHtml(prov.sourceName)} • ${escapeHtml(prov.retrievedAt || 'محلي')}</strong></div>
          <div class="prov-row"><span>المؤلف / السنة / الناشر</span><strong>${escapeHtml(rec.author || 'غير محدد')} • ${escapeHtml(rec.year || '—')} • ${escapeHtml(rec.publisher || rec.journal || '—')}</strong></div>
          <div class="prov-row"><span>إثبات اللغة (${Math.round((ar.confidence || 0) * 100)}%)</span><strong>${escapeHtml(ar.evidence)}</strong></div>
          ${rec.doi || rec.isbn ? `<div class="prov-row"><span>المعرّفات الموثّقة</span><strong dir="ltr">${escapeHtml(rec.doi ? `DOI: ${rec.doi}` : `ISBN: ${rec.isbn}`)}</strong></div>` : ''}
          ${prov.sourceLinks && prov.sourceLinks.length ? `<div class="prov-row"><span>الروابط المصدرية (${prov.sourceLinks.length})</span><span>${prov.sourceLinks.map((l) => `<a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" class="btn-link" style="font-size:0.72rem;">${escapeHtml(l.sourceName)} ↗</a>`).join(' ')}</span></div>` : ''}
          ${(prov.discrepancies || []).map((d) => `<div class="disc-alert"><strong>تعارض في ${escapeHtml(d.label)}:</strong> «${escapeHtml(d.primaryValue)}» (${escapeHtml(d.primarySource)}) مقابل «${escapeHtml(d.otherValue)}» (${escapeHtml(d.otherSource)}) — حُفظت القيمتان دون طمس.</div>`).join('')}
          ${canCiteDiscover ? '<button type="button" class="btn-secondary btn-xs full-w cite-disc-btn" style="margin-top:8px;">اكتشاف المراجع المستشهد بها والمقتبِسة (Citation Graph)</button>' : ''}
          <div class="cite-results-box hidden"></div>
        </div>
        <div class="item-foot">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn-secondary btn-xs prov-tgl-btn">التفاصيل ▾</button>
            <button type="button" class="btn-secondary btn-xs p-cite-btn">نسخ APA</button>
            <button type="button" class="btn-secondary btn-xs p-save-btn" ${isLocalSaved ? 'disabled' : ''}>${isLocalSaved ? 'محفوظ ✓' : 'تحميل ↓'}</button>
          </div>
          <button type="button" class="btn-gold btn-xs p-open-btn">${rec.isFullBook ? 'الفصول ←' : 'قراءة ←'}</button>
        </div>`;

      const chkWrap = card.querySelector('.sb-chk-wrap');
      const chk = card.querySelector('.sb-chk');
      const saveBtn = card.querySelector('.p-save-btn');
      cardRefs.set(idx, { card, chkWrap, chk, saveBtn });

      if (chk) {
        chk.addEventListener('change', () => {
          if (chk.checked) { selected.add(idx); card.style.borderColor = 'var(--accent)'; }
          else { selected.delete(idx); card.style.borderColor = ''; }
          if (listEl._syncBatchBar) listEl._syncBatchBar();
        });
      }

      const drawer = card.querySelector('.prov-drawer');
      card.querySelector('.prov-tgl-btn').addEventListener('click', (e) => {
        const open = drawer.classList.contains('hidden');
        drawer.classList.toggle('hidden', !open);
        e.target.textContent = open ? 'إخفاء ▴' : 'التفاصيل ▾';
      });

      const citeBtn = card.querySelector('.cite-disc-btn');
      if (citeBtn) {
        citeBtn.addEventListener('click', async () => {
          const cBox = card.querySelector('.cite-results-box');
          citeBtn.disabled = true; citeBtn.textContent = 'جاري فحص شبكة الاستشهادات الحقيقية...';
          cBox.classList.remove('hidden');
          try {
            const cRes = await window.GoldAcademic.discoverCitationReferences(rec);
            if (!cRes.items.length) cBox.innerHTML = '<span class="muted-sm">لا توجد استشهادات مفهرسة متاحة لهذا السجل.</span>';
            else cBox.innerHTML = `<strong style="font-size:0.75rem; color:var(--accent-ink);">مراجع مكتشفة عبر الاستشهادات (${cRes.items.length}):</strong>` + cRes.items.slice(0, 8).map((ci) => `<div class="mt-card" style="padding:7px 9px;"><strong style="font-size:0.78rem; display:block;">${escapeHtml(ci.title)}</strong><span class="muted-sm">${escapeHtml(ci.citationRelation || '')} • ${escapeHtml(ci.year || '—')} • ${escapeHtml(ci.dimensions.arabicEligibility.label)}</span></div>`).join('');
          } catch (err) { cBox.innerHTML = `<span class="err-text">${escapeHtml(err.message)}</span>`; }
          finally { citeBtn.disabled = false; citeBtn.textContent = 'تحديث شبكة الاستشهادات'; }
        });
      }

      const openRec = async () => {
        if (rec.isFullBook) { C.openFullBookChapters(rec); return; }
        if (rec.body && rec.body.length >= 220) { window.GoldReader.open(rec); return; }
        C.showToast('جاري تحميل النص الكامل للمصدر...', 'info');
        try {
          const full = (window.GoldGoogleSearch && (rec.googleCategory || /^gg-|^gbooks-/.test(String(rec.id || ''))))
            ? await window.GoldGoogleSearch.downloadSourceRecord(rec)
            : await window.GoldAcademic.resolveFullItem(rec);
          window.GoldReader.open(full);
        } catch (err) { C.showToast(err.message, 'error'); }
      };
      card.querySelector('.item-head').addEventListener('click', (e) => { if (!e.target.closest('input')) openRec(); });
      card.querySelector('.p-open-btn').addEventListener('click', openRec);

      card.querySelector('.p-cite-btn').addEventListener('click', async () => {
        const cits = window.GoldCore.buildAcademicCitations(rec);
        await window.GoldCore.copyTextReliable(cits.apa);
        C.showToast('تم نسخ التوثيق الأكاديمي (APA) ✓', 'success');
      });

      saveBtn.addEventListener('click', async () => {
        saveBtn.disabled = true; saveBtn.textContent = 'تحميل...';
        try {
          const full = rec.isFullBook
            ? await C.downloadFullBookForOffline(rec)
            : ((window.GoldGoogleSearch && (rec.googleCategory || /^gg-|^gbooks-/.test(String(rec.id || ''))))
              ? await window.GoldGoogleSearch.downloadSourceRecord(rec, (m) => { saveBtn.textContent = m; })
              : await window.GoldAcademic.resolveFullItem(rec));
          await C.saveOffline(full, true);
          saveBtn.textContent = 'محفوظ ✓';
          C.showToast(full.rawFileId ? 'تم تحميل وحفظ ملف PDF أوفلاين ✓' : 'تم تحميل وحفظ المصدر أوفلاين ✓', 'success');
        } catch (err) { saveBtn.textContent = 'تحميل ↓'; saveBtn.disabled = false; C.showToast(err.message, 'error'); }
      });

      return card;
    });
  }

  async function runUnifiedSearch(reset = true, resumeSessionObj = null) {
    const inp = document.getElementById('acadSearchInp');
    const q = resumeSessionObj ? resumeSessionObj.query : inp.value.trim();
    if (!q) return;
    inp.value = q;
    if (reset && !resumeSessionObj) C.recordSearchQuery(q);
    acadSearchQ = q;
    searchCatFilter = 'all';

    const kind = document.getElementById('acadKindSel').value;
    const strictAr = document.getElementById('strictArabicGateChk').checked;
    const noShortAbstracts = Boolean(document.getElementById('noShortAbstractsChk').checked);
    const domainStrict = Boolean(document.getElementById('domainStrictChk').checked);
    const excludeNarrowStudies = Boolean(document.getElementById('excludeNarrowStudiesChk') && document.getElementById('excludeNarrowStudiesChk').checked);
    const sortBy = document.getElementById('searchSortSel').value || 'relevance';
    const targetVol = Math.max(60, Number(document.getElementById('searchVolumeSel').value) || 150);
    const ggOpts = readAdvancedGoogleOpts();
    ggOpts.pages = targetVol >= 200 ? 3 : 2;
    if (noShortAbstracts && ggOpts.fileType === 'all') ggOpts.fileType = 'pdf';

    let enabledEngines = getSelectedMegaEngines();
    if (ggOpts.engineSelection === 'books_mega') {
      enabledEngines = ['google_web', 'google_books', 'internet_archive', 'doab', 'openlibrary', 'worldbank', 'openalex', 'hal', 'wikisource_ar'];
    }
    const budget = {
      ...readSearchBudgetFromUI(),
      maxProviders: 15,
      maxPagesPerQuery: targetVol >= 200 ? 3 : 2,
      maxRecords: targetVol,
      maxDurationMs: targetVol >= 200 ? 45000 : 32000,
      concurrency: 5
    };
    const st = document.getElementById('acadSearchStatus');
    const listEl = document.getElementById('acadSearchList');
    const moreBtn = document.getElementById('acadSearchMoreBtn');
    const execBar = document.getElementById('searchExecBar');
    const execLbl = document.getElementById('searchExecLbl');
    const execFill = document.getElementById('searchExecFill');
    const pauseBtn = document.getElementById('pauseResumeSearchBtn');
    const resumeBtn = document.getElementById('resumeSearchBtn');
    const hintBox = document.getElementById('googleSetupHint');
    const gBox = document.getElementById('googleGroundingBox');

    moreBtn.classList.add('hidden');
    resumeBtn.classList.add('hidden');
    hintBox.classList.add('hidden');
    gBox.classList.add('hidden');
    execBar.classList.remove('hidden');
    pauseBtn.textContent = 'إيقاف مؤقت';
    execFill.style.width = '10%';
    execLbl.textContent = 'جاري البحث في جوجل والمصادر العلمية...';
    if (reset && !resumeSessionObj) C.renderSkeletons(listEl, 3);

    try {
      const startTs = Date.now();
      const isNetOnline = window.GoldSyncOffline.isOnline();
      const useGoogle = isNetOnline && ggOpts.engineSelection !== 'academic_open' && window.GoldGoogleSearch && (enabledEngines.includes('google_web') || enabledEngines.includes('google_scholar') || enabledEngines.includes('google_books'));
      const useAcademic = !isNetOnline || ggOpts.engineSelection === 'all' || ggOpts.engineSelection === 'academic_open' || ggOpts.engineSelection === 'books_mega';
      const localPool = [...C.getBuiltInEssays(), ...C.getSaved(), ...window.GoldAcademic.CURATED_FULL_BOOKS.map((b) => ({ ...b, isBookCard: true, isFullBook: true }))];

      let googleOut = { items: [], enginesUsed: [], hasLiveGoogleWeb: false, aiGroundingSummary: '', errors: [] };
      let acadOut = { results: [], excludedByArabicGate: [], meta: { providersQueried: 0, mergedDuplicates: 0, preservedEditions: 0, canResume: false, stoppedReason: 'completed' } };

      const jobs = [];
      if (useGoogle) {
        jobs.push(window.GoldGoogleSearch.executeGoogleSearch(q, ggOpts).then((res) => { googleOut = res; }).catch(() => {}));
      }
      if (useAcademic) {
        jobs.push(window.GoldAcademic.executePrecisionSearch(q, {
          kind,
          strictArabicOnly: strictAr,
          noShortAbstracts,
          domainStrict,
          excludeNarrowStudies,
          sortBy,
          lang: ggOpts.lang,
          enabledEngines,
          budget,
          localCorpus: localPool,
          resumeFrom: resumeSessionObj,
          onProgress: (p) => {
            const pct = p.totalTasks ? Math.min(95, Math.round((p.doneTasks / p.totalTasks) * 100)) : 25;
            execFill.style.width = `${pct}%`;
            execLbl.textContent = p.status === 'paused'
              ? `متوقف مؤقتاً (${p.doneTasks}/${p.totalTasks}) — النتائج المكتملة محفوظة ✓`
              : `فحص ${p.currentProvider || '...'} (${p.doneTasks}/${p.totalTasks}) • سُجّل ${p.collectedCount}`;
          },
          onPartial: (partial) => {
            if (partial && Array.isArray(partial.results) && partial.results.length && !googleOut.items.length) {
              renderPrecisionResultCards(listEl, partial.results.slice(0, budget.maxRecords));
            }
          }
        }).then((res) => { acadOut = res; }));
      }

      await Promise.all(jobs);

      // إظهار تنبيه إعداد مفتاح Serper/SerpApi فقط إذا اختار المستخدم Google Web أو Scholar ولم يكن لديه مفتاح!
      if ((ggOpts.engineSelection === 'google_web' || ggOpts.engineSelection === 'google_scholar') && !googleOut.hasLiveGoogleWeb) {
        hintBox.classList.remove('hidden');
      }

      if (googleOut.aiGroundingSummary) {
        gBox.classList.remove('hidden');
        gBox.innerHTML = `<span class="pill" style="margin-bottom:6px;">ملخص بحث جوجل (مولّد بالذكاء من المصادر أدناه)</span><div>${renderEditorialMarkdown(googleOut.aiGroundingSummary)}</div>`;
      }

      // دمج وترتيب نتائج جوجل + المصادر الأكاديمية عبر نفس محرك التحقق الصارم وإزالة التكرار!
      const combinedRaw = [...googleOut.items, ...acadOut.results];
      const cons = window.GoldProtocol.consolidateRecords(combinedRaw);
      const ranked = window.GoldProtocol.evaluateAndRank(cons.records, q, { strictArabicOnly: strictAr, kind, noShortAbstracts, domainStrict, excludeNarrowStudies, sortBy });
      acadSearchItems = ranked.results.slice(0, budget.maxRecords);

      renderSearchCategoryChips(acadSearchItems);
      renderPrecisionResultCards(listEl, acadSearchItems);
      renderProviderEvidenceList();

      const elapsed = Date.now() - startTs;
      const engNames = googleOut.enginesUsed.length ? `${googleOut.enginesUsed.join(' + ')}` : '';
      const m = acadOut.meta || {};
      st.textContent = `${acadSearchItems.length} نتيجة مصنّفة وموثّقة (${elapsed}ms${engNames ? ` • ${engNames}` : ''} • دمج ${cons.mergedDuplicates + (m.mergedDuplicates || 0)} تكراراً)`;
      resumeBtn.classList.toggle('hidden', !m.canResume);
    } catch (err) {
      st.textContent = `تعذر إكمال البحث: ${err.message || ''}`;
    } finally {
      execBar.classList.add('hidden');
    }
  }

  function renderUnifiedGlossary() {
    const q = normalizeArabic(document.getElementById('glossFilterInp').value || '');
    const ifrs = (window.GOLD_IFRS_MATRIX || []).filter((m) => !q || normalizeArabic(`${m.code} ${m.name} ${m.rule}`).includes(q)).map((m) => ({ _isIfrs: true, ...m }));
    const gloss = (window.GOLD_OFFLINE_GLOSSARY || []).filter((g) => !q || normalizeArabic(`${g.ar} ${g.en} ${g.def}`).includes(q));
    const combined = [...ifrs, ...gloss];
    const box = document.getElementById('glossUnifiedList');
    if (!combined.length) { box.innerHTML = '<div class="empty-box">لا توجد مصطلحات أو معايير مطابقة للبحث.</div>'; return; }
    C.mountProgressiveList(box, combined, (item) => {
      const d = document.createElement('div'); d.className = 'mt-card';
      d.innerHTML = item._isIfrs
        ? `<div class="row-between"><strong>${escapeHtml(item.name)}</strong><span class="pill" dir="ltr">${escapeHtml(item.code)} • 2026</span></div><p class="muted-sm" style="margin-top:4px;">${escapeHtml(item.rule)}</p>`
        : `<div class="row-between"><strong>${escapeHtml(item.ar)}</strong><span class="muted-sm" dir="ltr">${escapeHtml(item.en)}</span></div><p class="muted-sm" style="margin-top:3px;">${escapeHtml(item.def)}</p>`;
      return d;
    });
  }



  function bindEvents() {
    document.getElementById('engPresetAllBtn').addEventListener('click', () => {
      document.querySelectorAll('.mega-eng-chk').forEach((c) => { c.checked = true; });
      C.getPrefs().enabledMegaEngines = getSelectedMegaEngines(); C.savePrefs();
      C.showToast('تم تفعيل جميع المحركات الـ 15 ✓', 'success');
    });
    document.getElementById('engPresetBooksBtn').addEventListener('click', () => {
      const bkIds = new Set(['google_web', 'google_books', 'internet_archive', 'doab', 'openlibrary', 'worldbank', 'openalex', 'hal', 'wikisource_ar']);
      document.querySelectorAll('.mega-eng-chk').forEach((c) => { c.checked = bkIds.has(c.dataset.eng); });
      C.getPrefs().enabledMegaEngines = getSelectedMegaEngines(); C.savePrefs();
      C.showToast('تم تفعيل محركات الكتب الكاملة و PDF فقط ✓', 'info');
    });


    // أزرار ربط وإعداد واختبار محرك بحث جوجل (V72.0)
    document.getElementById('openDirectGoogleBtn').addEventListener('click', () => {
      const q = document.getElementById('acadSearchInp').value.trim();
      if (!q) { C.showToast('اكتب كلمة البحث أولاً.', 'warning'); return; }
      const url = window.GoldGoogleSearch.buildDirectGoogleUrl(q, readAdvancedGoogleOpts());
      window.open(url, '_blank', 'noopener,noreferrer');
    });
    document.getElementById('jumpGoogleCfgBtn').addEventListener('click', () => {
      C.switchTab('settings');
      document.querySelectorAll('#settingsTabs .seg-tab').forEach((x) => x.classList.toggle('active', x.dataset.set === 'ai'));
      document.querySelectorAll('#tab-settings > .sub-view').forEach((v) => v.classList.remove('active'));
      document.getElementById('set-ai').classList.add('active');
      const card = document.getElementById('googleSearchCfgCard');
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    document.getElementById('saveGoogleCfgBtn').addEventListener('click', () => {
      window.GoldGoogleSearch.saveConfig({
        provider: document.getElementById('ggProvSel').value,
        serperKey: document.getElementById('ggSerperKeyInp').value.trim(),
        serpapiKey: document.getElementById('ggSerpapiKeyInp').value.trim()
      });
      C.showToast('تم حفظ إعدادات محرك بحث جوجل ✓', 'success');
    });
    document.getElementById('testGoogleSearchBtn').addEventListener('click', async () => {
      window.GoldGoogleSearch.saveConfig({
        provider: document.getElementById('ggProvSel').value,
        serperKey: document.getElementById('ggSerperKeyInp').value.trim(),
        serpapiKey: document.getElementById('ggSerpapiKeyInp').value.trim()
      });
      const fb = document.getElementById('ggTestFbLine');
      fb.textContent = 'جاري اختبار الاتصال بمحرك بحث جوجل...';
      try {
        const res = await window.GoldGoogleSearch.executeGoogleSearch('المحاسبة المالية IFRS', { mode: 'all', lang: 'ar' });
        fb.textContent = res.items.length
          ? `✓ متصل بنجاح (${res.enginesUsed.join(' + ')}) — جلب ${res.items.length} نتيجة حقيقية`
          : `لم تصل نتائج (${res.errors.join(' | ') || 'أدخل مفتاح Serper المجاني من serper.dev'})`;
      } catch (err) { fb.textContent = `تعذر الاختبار: ${err.message}`; }
    });

    // ضوابط البحث الدقيق القابل للإيقاف والاستئناف + فحص المزودين + الاختبار المعياري (V68.0)
    document.getElementById('pauseResumeSearchBtn').addEventListener('click', (e) => {
      const isPausedNow = e.target.textContent.includes('استئناف');
      window.GoldAcademic.controlPrecisionSearch(isPausedNow ? 'resume' : 'pause');
      e.target.textContent = isPausedNow ? 'إيقاف مؤقت' : '▶ استئناف';
    });
    document.getElementById('cancelSearchBtn').addEventListener('click', () => {
      window.GoldAcademic.controlPrecisionSearch('cancel');
      C.showToast('جاري إيقاف البحث بأمان مع حفظ النتائج المكتملة...', 'warning');
    });
    document.getElementById('resumeSearchBtn').addEventListener('click', async () => {
      const sess = await window.GoldProtocol.loadResumableSession();
      if (!sess || !sess.query) { C.showToast('لا توجد جلسة بحث متوقفة للاستئناف.', 'info'); return; }
      runUnifiedSearch(false, sess);
    });
    document.getElementById('probeAllProvidersBtn').addEventListener('click', async (e) => {
      e.target.disabled = true; e.target.textContent = 'جاري الفحص الفعلي...';
      await window.GoldAcademic.probeAllProviders(() => renderProviderEvidenceList());
      e.target.disabled = false; e.target.textContent = 'فحص الاتصال الفعلي الآن';
      C.showToast('اكتمل الفحص الفعلي لجميع المزودين الستة ✓', 'success');
    });


  }

  function init(ctx) {
    C = ctx;
  }

  return {
    init,
    bindEvents,
    readSearchBudgetFromUI,
    renderProviderEvidenceList,
    renderMegaEnginesChecklist,
    getSelectedMegaEngines,
    readAdvancedGoogleOpts,
    renderSearchCategoryChips,
    renderPrecisionResultCards,
    runUnifiedSearch,
    renderUnifiedGlossary
  };
})();
