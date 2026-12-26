/* وحدة تحكم الموسوعة الهرمية، إدارة المكتبة، سلة المحذوفات، التنزيل الثنائي، Gmail وQR وGitHub AL-MIZAN V81.0 */
window.GoldUILibrary = (() => {
  'use strict';

  const { STORES, put, del, normalizeArabic, escapeHtml, smartClip, formatArabicDuration } = window.GoldCore;
  let C = null;
  let renderDlList = () => {};
  let importMultipleFilesList = async () => null;

  async function renderTrashVault() {
    if (!window.GoldVault || !window.GoldVault.listTrash) return;
    const list = await window.GoldVault.listTrash();
    const cntEl = document.getElementById('libTrashCnt');
    if (cntEl) cntEl.textContent = String(list.length);
    const box = document.getElementById('libTrashList');
    if (!box) return;
    box.innerHTML = '';
    if (!list.length) {
      box.innerHTML = '<p class="muted-sm">سلة المحذوفات فارغة ✓</p>';
      return;
    }
    const storeLabels = { savedArticles: 'مرجع محفوظ', excerptsStore: 'بطاقة/اقتباس', bookmarksStore: 'إشارة مرجعية' };
    list.forEach((tr) => {
      const daysLeft = Math.max(1, Math.ceil(((tr.expiresAt || Date.now()) - Date.now()) / 86400000));
      const row = document.createElement('div'); row.className = 'snap-row';
      row.innerHTML = `<div style="min-width:0; flex:1;"><strong style="display:block; font-size:0.8rem;">${escapeHtml(smartClip(tr.label, 48))}</strong><span class="muted-sm">${storeLabels[tr.storeName] || 'عنصر'} • يُحذف تلقائياً خلال ${daysLeft} يوم</span></div><button type="button" class="btn-gold btn-xs tr-restore">استعادة ↩</button>`;
      row.querySelector('.tr-restore').addEventListener('click', async () => {
        await window.GoldVault.restoreFromTrash(tr.key);
        await C.reloadVault();
        await renderTrashVault();
        C.showToast('تمت استعادة العنصر من سلة المحذوفات ✓', 'success');
      });
      box.appendChild(row);
    });
  }


  // ==================== المرحلة الثالثة (V79.0): شجرة الموسوعة القابلة للتعديل + لوحة القراءة + إدارة المكتبة ====================
  function renderEncyclopediaTree() {
    if (!window.GoldEncyclopedia) return;
    const tree = window.GoldEncyclopedia.getTree();
    const domSel = document.getElementById('newSpecDomSel');
    if (domSel) {
      const prev = domSel.value;
      domSel.innerHTML = tree.map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.name)}</option>`).join('');
      if (prev && tree.some((d) => d.id === prev)) domSel.value = prev;
    }
    const batchSel = document.getElementById('libBatchTargetSpecSel');
    if (batchSel) {
      batchSel.innerHTML = window.GoldEncyclopedia.flattenSpecialties().map((s) => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.domainName)} ← ${escapeHtml(s.name)}</option>`).join('');
    }
    const host = document.getElementById('encycTreeHost');
    if (!host) return;
    host.innerHTML = '';
    tree.forEach((dom) => {
      const card = document.createElement('div'); card.className = 'mt-card';
      card.innerHTML = `<div class="row-between" style="margin-bottom:6px;"><strong style="font-size:0.86rem; color:var(--accent-ink);">${escapeHtml(dom.name)} (${dom.specialties.length})</strong></div><div class="stack dom-specs"></div>`;
      const spBox = card.querySelector('.dom-specs');
      dom.specialties.forEach((sp, idx) => {
        const row = document.createElement('div'); row.className = 'snap-row';
        row.innerHTML = `<button type="button" class="btn-link sp-filter" style="text-align:right; flex:1; font-size:0.78rem;">${escapeHtml(sp.name)}</button><div style="display:flex; gap:3px; flex-shrink:0;"><button type="button" class="btn-secondary btn-xs sp-up" style="min-height:28px; padding:2px 6px;" ${idx === 0 ? 'disabled' : ''}>↑</button><button type="button" class="btn-secondary btn-xs sp-dn" style="min-height:28px; padding:2px 6px;" ${idx === dom.specialties.length - 1 ? 'disabled' : ''}>↓</button><button type="button" class="btn-secondary btn-xs sp-ren" style="min-height:28px; padding:2px 6px;">تعديل</button><button type="button" class="btn-link sp-del" style="color:var(--danger); padding:2px 5px;">✕</button></div>`;
        row.querySelector('.sp-filter').addEventListener('click', () => {
          if (C.switchLibrarySubTab) C.switchLibrarySubTab('refs');
          const li = document.getElementById('libFilterInp');
          if (li) { li.value = sp.name; li.dispatchEvent(new Event('input', { bubbles: true })); }
          C.showToast(`تصفية حسب: ${sp.name}`, 'info');
        });
        row.querySelector('.sp-up').addEventListener('click', () => { window.GoldEncyclopedia.moveSpecialty(dom.id, sp.id, -1); renderEncyclopediaTree(); });
        row.querySelector('.sp-dn').addEventListener('click', () => { window.GoldEncyclopedia.moveSpecialty(dom.id, sp.id, 1); renderEncyclopediaTree(); });
        row.querySelector('.sp-ren').addEventListener('click', async () => {
          const nm = await C.openCustomDialog({ title: 'تعديل اسم التخصص', inputs: [{ placeholder: 'الاسم الجديد...', value: sp.name }], okLabel: 'حفظ ✓' });
          if (nm) { window.GoldEncyclopedia.renameSpecialty(dom.id, sp.id, nm); renderEncyclopediaTree(); C.showToast('تم تعديل التخصص ✓', 'success'); }
        });
        row.querySelector('.sp-del').addEventListener('click', async () => {
          const ok = await C.openCustomDialog({ title: 'حذف التخصص من الشجرة؟', message: `سيُزال «${sp.name}» من شجرة التصنيفات (تبقى مستنداتك محفوظة).`, okLabel: 'حذف', danger: true });
          if (ok) { window.GoldEncyclopedia.deleteSpecialty(dom.id, sp.id); renderEncyclopediaTree(); }
        });
        spBox.appendChild(row);
      });
      host.appendChild(card);
    });
  }

  function renderReadingProgressDashboard() {
    const box = document.getElementById('libProgressDashboard');
    if (!box) return;
    const pool = [...C.getSaved(), ...C.getBuiltInEssays()];
    const pMap = C.getPrefs().progressMap || {};
    const readSet = new Set(C.getPrefs().readIds || []);
    const started = pool.filter((a) => (Number(pMap[a.id]) || 0) > 0 || readSet.has(a.id));
    const completed = started.filter((a) => readSet.has(a.id) || (Number(pMap[a.id]) || 0) >= 90);
    const inProgress = started.filter((a) => !completed.some((c) => c.id === a.id)).sort((a, b) => (Number(pMap[b.id]) || 0) - (Number(pMap[a.id]) || 0));
    const totSec = (Number(C.getPrefs().readingSeconds) || 0) + (Number(C.getPrefs().listeningSeconds) || 0);

    box.innerHTML = `
      <div class="grid-3" style="margin-bottom:8px;">
        <div class="kpi-tile-sm"><strong class="tnum">${inProgress.length}</strong><span>قيد القراءة</span></div>
        <div class="kpi-tile-sm"><strong class="tnum">${completed.length}</strong><span>مكتملة ✓</span></div>
        <div class="kpi-tile-sm"><strong class="tnum">${formatArabicDuration(totSec)}</strong><span>إجمالي القراءة</span></div>
      </div>
      <div class="stack prog-in-list"></div>`;
    const listBox = box.querySelector('.prog-in-list');
    if (!listBox) return;
    if (!inProgress.length && !completed.length) {
      listBox.innerHTML = '<p class="muted-sm">افتح أي مرجع ليبدأ تتبع التقدم تلقائياً مع استكمال فوري من آخر موضع.</p>';
      return;
    }
    [...inProgress.slice(0, 6), ...completed.slice(0, 4)].forEach((art) => {
      const pct = readSet.has(art.id) ? 100 : Math.min(99, Math.round(Number(pMap[art.id]) || 0));
      const row = document.createElement('div'); row.className = 'snap-row';
      row.innerHTML = `<div style="flex:1; min-width:0;"><strong style="font-size:0.8rem; display:block;">${escapeHtml(smartClip(art.title, 44))}</strong><div class="prog-track" style="margin-top:4px;"><div class="prog-fill" style="width:${pct}%;"></div></div><span class="muted-sm">${pct}% • ${escapeHtml(art.category || 'مرجع')}</span></div><button type="button" class="btn-gold btn-xs pr-resume">استكمال ←</button>`;
      row.querySelector('.pr-resume').addEventListener('click', () => window.GoldReader.open(art));
      listBox.appendChild(row);
    });
  }

  function renderLibraryBatchManager() {
    const box = document.getElementById('libManageList');
    if (!box) return;
    box.innerHTML = '';
    if (!C.getSaved().length) {
      box.innerHTML = '<p class="muted-sm">لا توجد مستندات محفوظة للإدارة الجماعية بعد.</p>';
      return;
    }
    C.getSaved().slice(0, 40).forEach((art) => {
      const row = document.createElement('div'); row.className = 'snap-row';
      row.innerHTML = `<input type="checkbox" class="lib-mg-chk" data-docid="${escapeHtml(art.id)}" style="width:18px; height:18px; accent-color:var(--accent); flex-shrink:0;" /><div style="flex:1; min-width:0;"><strong style="font-size:0.79rem; display:block;">${escapeHtml(smartClip(art.title, 42))}</strong><span class="muted-sm">${escapeHtml(art.category || 'غير مصنف')} • ${escapeHtml(art.author || 'محلي')}</span></div><button type="button" class="btn-secondary btn-xs mg-edit">تعديل</button>`;
      row.querySelector('.mg-edit').addEventListener('click', async () => {
        const res = await C.openCustomDialog({
          title: 'تعديل اسم وبيانات المستند (الأصل يبقى محفوظاً)',
          inputs: [
            { placeholder: 'العنوان...', value: art.title || '' },
            { placeholder: 'المؤلف / الناشر...', value: art.author || '' },
            { placeholder: 'التخصص / التصنيف...', value: art.category || '' }
          ],
          okLabel: 'حفظ التعديلات ✓'
        });
        if (!res) return;
        const vals = Array.isArray(res) ? res : [res];
        const updated = { ...art, title: (vals[0] || art.title).trim(), author: (vals[1] || art.author || '').trim(), category: (vals[2] || art.category || '').trim(), updatedAt: Date.now() };
        await put(STORES.SAVED, updated);
        await C.reloadVault();
        C.showToast('تم تحديث بيانات المستند الوصفية ✓', 'success');
      });
      box.appendChild(row);
    });
  }



  function bindEvents() {
    // ==================== ربط المرحلة الثالثة (V79.0): شجرة الموسوعة وإدارة المكتبة الجماعية ====================
    const addDomBtn = document.getElementById('addDomainBtn');
    if (addDomBtn) addDomBtn.addEventListener('click', () => {
      const inp = document.getElementById('newDomainNameInp');
      const v = (inp && inp.value || '').trim();
      if (!v) return;
      window.GoldEncyclopedia.addDomain(v);
      inp.value = '';
      renderEncyclopediaTree();
      C.showToast(`تمت إضافة المجال المعرفي «${v}» ✓`, 'success');
    });
    const addSpBtn = document.getElementById('addSpecBtn');
    if (addSpBtn) addSpBtn.addEventListener('click', () => {
      const domId = (document.getElementById('newSpecDomSel') && document.getElementById('newSpecDomSel').value) || '';
      const inp = document.getElementById('newSpecNameInp');
      const v = (inp && inp.value || '').trim();
      if (!domId || !v) return;
      window.GoldEncyclopedia.addSpecialty(domId, v);
      inp.value = '';
      renderEncyclopediaTree();
      C.showToast(`تمت إضافة التخصص «${v}» ✓`, 'success');
    });
    const selAllMg = document.getElementById('libBatchSelAllBtn');
    if (selAllMg) selAllMg.addEventListener('click', () => {
      const chks = Array.from(document.querySelectorAll('.lib-mg-chk'));
      const allOn = chks.length && chks.every((c) => c.checked);
      chks.forEach((c) => { c.checked = !allOn; });
    });
    const mvMg = document.getElementById('libBatchMoveBtn');
    if (mvMg) mvMg.addEventListener('click', async () => {
      const targetCat = (document.getElementById('libBatchTargetSpecSel') && document.getElementById('libBatchTargetSpecSel').value) || '';
      const ids = Array.from(document.querySelectorAll('.lib-mg-chk:checked')).map((c) => c.dataset.docid);
      if (!ids.length || !targetCat) { C.showToast('حدد مستنداً واحداً على الأقل للنقل.', 'warning'); return; }
      for (const id of ids) {
        const doc = C.getSaved().find((a) => a.id === id);
        if (doc) await put(STORES.SAVED, { ...doc, category: targetCat, updatedAt: Date.now() });
      }
      await C.reloadVault();
      C.showToast(`تم نقل ${ids.length} مستنداً إلى «${targetCat}» ✓`, 'success');
    });
    const delMg = document.getElementById('libBatchDelBtn');
    if (delMg) delMg.addEventListener('click', async () => {
      const ids = Array.from(document.querySelectorAll('.lib-mg-chk:checked')).map((c) => c.dataset.docid);
      if (!ids.length) { C.showToast('حدد المستندات المراد حذفها أولاً.', 'warning'); return; }
      const linkedNotes = ids.filter((id) => Boolean((C.getPrefs().personalNotes || {})[id])).length;
      const noteWarn = linkedNotes ? ` (تنبيه: ${linkedNotes} منها مرتبطة بملاحظات شخصية تبقى محفوظة وتُستعاد مع المرجع من سلة الـ 7 أيام).` : '';
      const ok = await C.openCustomDialog({ title: `نقل ${ids.length} مستنداً لسلة المحذوفات؟`, message: `تُحفظ المستندات في سلة المحذوفات 7 أيام قابلة للاستعادة.${noteWarn}`, okLabel: 'نقل للسلة', danger: true });
      if (!ok) return;
      for (const id of ids) {
        const doc = C.getSaved().find((a) => a.id === id);
        if (doc) {
          await window.GoldVault.moveToTrash({ storeName: STORES.SAVED, item: doc, label: doc.title });
          await del(STORES.SAVED, id);
        }
      }
      await C.reloadVault(); await renderTrashVault();
      C.showToast(`نُقل ${ids.length} مستنداً لسلة المحذوفات (7 أيام) ✓`, 'warning');
    });
    const dedupeMg = document.getElementById('libDedupeNowBtn');
    if (dedupeMg) dedupeMg.addEventListener('click', async () => {
      const seenHash = new Set(), seenTitle = new Set();
      const dups = [];
      for (const a of C.getSaved()) {
        const hk = a.sha256 ? `sha:${a.sha256}` : '';
        const tk = `t:${normalizeArabic(a.title || '')}|y:${a.year || ''}`;
        if ((hk && seenHash.has(hk)) || seenTitle.has(tk)) dups.push(a);
        else { if (hk) seenHash.add(hk); seenTitle.add(tk); }
      }
      if (!dups.length) { C.showToast('مكتبتك نظيفة 100% — لا توجد نسخ مكررة ✓', 'success'); return; }
      const ok = await C.openCustomDialog({ title: `تم اكتشاف ${dups.length} نسخة مكررة`, message: 'سيتم نقل النسخ المكررة المطابقة لسلة المحذوفات (مع الإبقاء على الطبعات والسنوات المختلفة).', okLabel: 'تنظيف المكررات' });
      if (!ok) return;
      for (const d of dups) {
        await window.GoldVault.moveToTrash({ storeName: STORES.SAVED, item: d, label: d.title });
        await del(STORES.SAVED, d.id);
      }
      await C.reloadVault(); await renderTrashVault();
      C.showToast(`تم تنظيف ${dups.length} نسخة مكررة بأمان ✓`, 'success');
    });

    // ==================== ربط لوحة التنزيل الثنائي والمختبر والجامعة وQR (V76.0) ====================
    renderDlList = () => {
      const box = document.getElementById('downloadManagerList');
      if (box && window.GoldBinaryDownloader) {
        box.innerHTML = window.GoldBinaryDownloader.renderDownloadManagerHtml();
        box.querySelectorAll('.dl-retry-btn').forEach((btn) => btn.addEventListener('click', async () => {
          const job = window.GoldBinaryDownloader.loadJobs().find((j) => j.id === btn.dataset.dlId);
          if (!job || !job.url) return;
          C.showToast('جاري إعادة محاولة التنزيل والتحقق...', 'info');
          await window.GoldBinaryDownloader.downloadAndArchiveDocument({ url: job.url, title: job.title, sourceName: job.sourceName, onUpdate: renderDlList });
          renderDlList();
        }));
      }
    };
    // ==================== ربط V78.0: السحب والإفلات + استيراد مجلد + مسح صفحة + تعلّم من مكتبتي + GitHub ====================
    importMultipleFilesList = async (filesArr, openFirst = false) => {
      const list = Array.from(filesArr || []);
      if (!list.length) return null;
      const lbl = document.getElementById('impProgLbl');
      const keepRaw = document.getElementById('keepRawPdfChk').checked;
      const autoCards = Boolean(document.getElementById('impAutoCardsChk') && document.getElementById('impAutoCardsChk').checked);
      let okCnt = 0, firstDoc = null, addedCards = 0;
      for (let i = 0; i < list.length; i++) {
        const f = list[i];
        const relFolder = (f.webkitRelativePath && f.webkitRelativePath.includes('/')) ? f.webkitRelativePath.split('/').slice(0, -1).join(' / ') : '';
        if (lbl) lbl.textContent = `استيراد ${i + 1}/${list.length}: ${f.name}...`;
        try {
          const parsed = await window.GoldImporters.importAnyDocument(f, {}, (msg) => { if (lbl) lbl.textContent = `[${i + 1}/${list.length}] ${msg}`; });
          let rawId = null;
          if (keepRaw && f.size <= 35 * 1024 * 1024) {
            rawId = `raw-up-${Date.now()}-${i}`;
            await put(STORES.RAW_FILES, { id: rawId, name: f.name, mime: f.type || 'application/octet-stream', size: f.size, data: await f.arrayBuffer(), createdAt: Date.now() });
          }
          for (const ch of (parsed.chapters || [])) {
            const hier = window.GoldEncyclopedia ? window.GoldEncyclopedia.classifyHierarchy(ch) : { domainId: 'dom_accounting', specialtyId: 'acc_fin', specialtyName: 'ملفات مستوردة', pathLabel: 'ملفات مستوردة', isNarrowStudy: false };
            const docToSave = { ...ch, rawFileId: rawId, folderPath: relFolder, category: relFolder || hier.specialtyName, domainId: hier.domainId, accountingDomainId: hier.specialtyId, hierarchyPath: hier.pathLabel, isNarrowEmpirical: Boolean(hier.isNarrowStudy) };
            await C.saveOffline(docToSave, true);
            if (!firstDoc) firstDoc = docToSave;
            if (autoCards && addedCards < 30) {
              for (const fc of C.extractFreeFlashcards(docToSave, Math.min(8, 30 - addedCards))) { await put(STORES.EXCERPTS, fc); addedCards++; }
            }
          }
          okCnt++;
        } catch (err) {
          C.showToast(`تعذر استيراد ${f.name}: ${err.message}`, 'warning');
        }
      }
      await C.reloadVault();
      if (lbl) lbl.textContent = `✓ اكتمل استيراد ${okCnt} من ${list.length} ملفاً`;
      C.showToast(`تم استيراد ${okCnt} ملفاً بنجاح ✓`, 'success');
      return openFirst ? firstDoc : null;
    };

    const folderInp = document.getElementById('importFolderInp');
    if (folderInp) folderInp.addEventListener('change', async (e) => { await importMultipleFilesList(e.target.files); e.target.value = ''; });

    const dropZone = document.getElementById('impDropZone');
    if (dropZone) {
      ['dragenter', 'dragover'].forEach((ev) => dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--green)'; }));
      ['dragleave', 'drop'].forEach((ev) => dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent)'; }));
      dropZone.addEventListener('drop', async (e) => {
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) await importMultipleFilesList(e.dataTransfer.files);
      });
    }

    const curDlPol = window.GoldBinaryDownloader ? window.GoldBinaryDownloader.getDownloadPolicy() : null;
    if (curDlPol) {
      const szEl = document.getElementById('dlPolSizeInp'); if (szEl) szEl.value = String(curDlPol.maxSizeMB);
      const tmEl = document.getElementById('dlPolTimeInp'); if (tmEl) tmEl.value = String(curDlPol.timeoutSec);
      const rtEl = document.getElementById('dlPolRetryInp'); if (rtEl) rtEl.value = String(curDlPol.maxRetries);
      const wfEl = document.getElementById('dlWifiOnlyChk'); if (wfEl) wfEl.checked = Boolean(curDlPol.wifiOnly);
    }
    ['dlPolSizeInp', 'dlPolTimeInp', 'dlPolRetryInp', 'dlWifiOnlyChk'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', () => {
        if (!window.GoldBinaryDownloader) return;
        window.GoldBinaryDownloader.saveDownloadPolicy({
          maxSizeMB: Number(document.getElementById('dlPolSizeInp').value) || 35,
          timeoutSec: Number(document.getElementById('dlPolTimeInp').value) || 24,
          maxRetries: Number(document.getElementById('dlPolRetryInp').value) || 2,
          wifiOnly: Boolean(document.getElementById('dlWifiOnlyChk') && document.getElementById('dlWifiOnlyChk').checked)
        });
        C.showToast('تم حفظ سياسة التنزيل ✓', 'info');
      });
    });
    const resPendBtn = document.getElementById('resumePendingDlBtn');
    if (resPendBtn) resPendBtn.addEventListener('click', async () => {
      if (!window.GoldBinaryDownloader) return;
      const pend = window.GoldBinaryDownloader.getPendingOrFailedJobs();
      if (!pend.length) { C.showToast('لا توجد تنزيلات معلّقة أو فاشلة للاستكمال ✓', 'info'); return; }
      resPendBtn.disabled = true; resPendBtn.textContent = `جاري (${pend.length})...`;
      const out = await window.GoldBinaryDownloader.resumePendingQueue(renderDlList);
      if (out.ok > 0) await C.reloadVault();
      renderDlList();
      resPendBtn.disabled = false; resPendBtn.textContent = 'استكمال المعلّقة ↻';
      C.showToast(`استكمال القائمة: نجح ${out.ok} من ${out.total}${out.failed ? ` (فشل/مؤجّل ${out.failed})` : ' ✓'}`, out.ok ? 'success' : 'warning');
    });

    const scanBtn = document.getElementById('scanPageDocsBtn');
    if (scanBtn) scanBtn.addEventListener('click', async () => {
      const pageUrl = (document.getElementById('directBinUrlInp').value || '').trim();
      const box = document.getElementById('pageFoundDocsBox');
      if (!pageUrl || !box) { C.showToast('أدخل رابط صفحة الويب أولاً.', 'warning'); return; }
      box.innerHTML = '<span class="muted-sm">جاري فحص الصفحة واكتشاف روابط المستندات الأصلية...</span>';
      try {
        const links = await window.GoldBinaryDownloader.discoverDocumentLinksFromPage(pageUrl);
        if (!links.length) { box.innerHTML = '<span class="muted-sm">لم يُعثر على روابط PDF/DOCX/XLSX مباشرة داخل هذه الصفحة.</span>'; return; }
        box.innerHTML = '';
        links.slice(0, 12).forEach((lk) => {
          const row = document.createElement('div'); row.className = 'snap-row';
          row.innerHTML = `<div style="min-width:0; flex:1;"><strong style="font-size:0.78rem; display:block;">${escapeHtml(lk.title)}</strong><span class="muted-sm">${escapeHtml(lk.ext)}</span></div><button type="button" class="btn-gold btn-xs pg-dl-one">تنزيل ↓</button>`;
          row.querySelector('.pg-dl-one').addEventListener('click', async (ev) => {
            ev.target.disabled = true; ev.target.textContent = 'جاري...';
            const res = await window.GoldBinaryDownloader.downloadAndArchiveDocument({ url: lk.url, title: lk.title, sourceName: 'استخراج صفحة', expectedKind: 'auto', onUpdate: renderDlList });
            if (res.ok) await C.reloadVault();
            renderDlList();
            ev.target.textContent = res.ok ? 'مؤرشف ✓' : 'فشل';
          });
          box.appendChild(row);
        });
      } catch (err) { box.innerHTML = `<span class="err-text">${escapeHtml(err.message)}</span>`; }
    });

    const buildLearnBtn = document.getElementById('buildLearnPlanBtn');
    if (buildLearnBtn) buildLearnBtn.addEventListener('click', () => {
      const selId = (document.getElementById('learnBookSel') && document.getElementById('learnBookSel').value) || '';
      const pool = [...C.getSaved(), ...C.getBuiltInEssays()];
      const art = pool.find((a) => a.id === selId) || pool[0];
      const out = document.getElementById('learnPlanOutBox');
      if (!art || !out || !window.GoldUniversity) return;
      const plan = window.GoldUniversity.buildLearnFromBookPlan(art);
      out.innerHTML = `
        <div class="muted-sm" style="font-weight:700; color:var(--accent-ink);">خطة تعلم لـ «${escapeHtml(plan.title)}» (${plan.estimatedDays} محاور):</div>
        ${plan.units.map((u) => `<div class="mt-card" style="padding:7px 9px;"><strong style="font-size:0.78rem;">اليوم ${u.day}: ${escapeHtml(u.title)}</strong><p class="muted-sm" style="margin-top:2px;">${escapeHtml(u.excerpt)}</p></div>`).join('')}
        <button type="button" id="pushPlanCardsBtn" class="btn-primary btn-xs">إضافة ${plan.flashcards.length} بطاقات للمراجعة المتباعدة SM-2 +</button>`;
      const pushBtn = out.querySelector('#pushPlanCardsBtn');
      if (pushBtn) pushBtn.addEventListener('click', async () => {
        for (let i = 0; i < plan.flashcards.length; i++) {
          const fc = plan.flashcards[i];
          await put(STORES.EXCERPTS, { id: `lfl-${Date.now()}-${i}`, articleId: art.id, articleTitle: art.title, text: `س: ${fc.q}
ج: ${fc.a}`, createdAt: Date.now() });
        }
        await C.reloadVault();
        C.showToast(`تمت إضافة ${plan.flashcards.length} بطاقة استرجاع نشط من الكتاب ✓`, 'success');
      });
    });

    const ghBtn = document.getElementById('ghListDocsBtn');
    if (ghBtn) ghBtn.addEventListener('click', async () => {
      const slug = (document.getElementById('ghRepoSlugInp').value || '').trim();
      const box = document.getElementById('ghDocsResultsBox');
      if (!box) return;
      box.innerHTML = '<span class="muted-sm">جاري قراءة مستندات المستودع من GitHub...</span>';
      try {
        const docs = await window.GoldUniversity.listGitHubRepoDocuments(slug);
        if (!docs.length) { box.innerHTML = '<span class="muted-sm">لم يُعثر على ملفات PDF/MD/DOCX في جذر المستودع.</span>'; return; }
        box.innerHTML = '';
        docs.slice(0, 10).forEach((d) => {
          const row = document.createElement('div'); row.className = 'snap-row';
          row.innerHTML = `<span class="muted-sm" dir="ltr" style="flex:1;">${escapeHtml(d.name)} (${Math.max(1, Math.round(d.size / 1024))} KB)</span><button type="button" class="btn-gold btn-xs gh-dl-btn">استيراد ↓</button>`;
          row.querySelector('.gh-dl-btn').addEventListener('click', async (ev) => {
            if (!d.downloadUrl) return;
            ev.target.disabled = true; ev.target.textContent = 'جاري...';
            const res = await window.GoldBinaryDownloader.downloadAndArchiveDocument({ url: d.downloadUrl, title: d.name, sourceName: `GitHub (${d.repo})`, expectedKind: 'auto', onUpdate: renderDlList });
            if (res.ok) await C.reloadVault();
            renderDlList();
            ev.target.textContent = res.ok ? 'مؤرشف ✓' : 'فشل';
          });
          box.appendChild(row);
        });
      } catch (err) { box.innerHTML = `<span class="err-text">${escapeHtml(err.message)}</span>`; }
    });

    const binDlBtn = document.getElementById('directBinDlBtn');
    if (binDlBtn) binDlBtn.addEventListener('click', async () => {
      const url = (document.getElementById('directBinUrlInp').value || '').trim();
      if (!url) { C.showToast('أدخل رابط الملف المباشر أولاً.', 'warning'); return; }
      const res = await window.GoldBinaryDownloader.downloadAndArchiveDocument({ url, title: url.split('/').pop() || 'مستند', sourceName: 'رابط مباشر', expectedKind: 'auto', onUpdate: renderDlList });
      if (res.ok) await C.reloadVault();
      renderDlList();
      C.showToast(res.ok ? (res.duplicate ? 'الملف موجود مسبقاً (تطابق SHA-256) ✓' : 'تم تنزيل وحفظ الملف الأصلي والتحقق منه ✓') : res.error, res.ok ? 'success' : 'error');
    });
    const qrInp = document.getElementById('qrUrlInp');
    const qrPrev = document.getElementById('qrPreviewBox');
    if (qrInp && qrPrev) {
      const updQr = () => {
        const v = qrInp.value.trim();
        qrPrev.innerHTML = v ? `<img src="${window.GoldUniversity.buildDocumentQrSvgDataUrl(v)}" alt="بطاقة QR للمستند" style="width:100%; max-width:260px; border-radius:10px;" />` : '';
      };
      qrInp.addEventListener('input', updQr);
      updQr();
    }
    const qrImgInp = document.getElementById('qrImageFileInp');
    if (qrImgInp) qrImgInp.addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const val = await window.GoldUniversity.scanQrFromImageFile(f);
        const qi = document.getElementById('qrUrlInp');
        if (qi) { qi.value = val; qi.dispatchEvent(new Event('input', { bubbles: true })); }
        C.showToast('تمت قراءة رابط QR — اضغط «فحص وتنزيل» للتحقق والأرشفة ✓', 'success');
      } catch (err) { C.showToast(err.message, 'warning'); }
      e.target.value = '';
    });

    const gmBtn = document.getElementById('gmailSearchBtn');
    if (gmBtn) gmBtn.addEventListener('click', async () => {
      const tok = (document.getElementById('gmailOauthTokInp').value || '').trim();
      const out = document.getElementById('gmailResultsBox');
      if (!out) return;
      out.innerHTML = '<span class="muted-sm">جاري البحث في رسائل المحاسبة والمرفقات (قراءة فقط)...</span>';
      try {
        const rows = await window.GoldUniversity.searchGmailAccountingAttachments(tok);
        if (!rows.length) { out.innerHTML = '<span class="muted-sm">لا توجد رسائل مطابقة.</span>'; return; }
        out.innerHTML = '';
        rows.forEach((r) => {
          const card = document.createElement('div'); card.className = 'mt-card';
          const atts = Array.isArray(r.attachments) ? r.attachments : [];
          card.innerHTML = `<strong style="display:block; font-size:0.82rem;">${escapeHtml(r.subject)}</strong><div class="muted-sm" style="margin-bottom:5px;">${escapeHtml(r.from)} • ${escapeHtml(r.date)}</div><div class="stack gm-atts"></div>`;
          const aBox = card.querySelector('.gm-atts');
          if (!atts.length) {
            aBox.innerHTML = '<span class="muted-sm">بدون مرفقات PDF/Excel/Word</span>';
          } else {
            atts.forEach((att) => {
              const row = document.createElement('div'); row.className = 'row-between';
              row.innerHTML = `<span class="muted-sm" dir="ltr">${escapeHtml(att.filename)} (${Math.max(1, Math.round(att.size / 1024))} KB)</span><button type="button" class="btn-gold btn-xs gm-imp-btn">استيراد أصلي ↓</button>`;
              row.querySelector('.gm-imp-btn').addEventListener('click', async (ev) => {
                ev.target.disabled = true; ev.target.textContent = 'جاري...';
                try {
                  const res = await window.GoldUniversity.importGmailAttachmentBinary({
                    accessToken: tok, messageId: r.messageId, attachmentId: att.attachmentId,
                    filename: att.filename, mimeType: att.mimeType, from: r.from, subject: r.subject, onUpdate: renderDlList
                  });
                  await C.reloadVault(); renderDlList();
                  ev.target.textContent = res.duplicate ? 'موجود ✓' : 'مؤرشف ✓';
                  C.showToast(res.duplicate ? 'المرفق موجود مسبقاً (تطابق SHA-256) ✓' : `تمت أرشفة ${att.filename} في المكتبة المحاسبية ✓`, 'success');
                } catch (err) { ev.target.disabled = false; ev.target.textContent = 'استيراد أصلي ↓'; C.showToast(err.message, 'error'); }
              });
              aBox.appendChild(row);
            });
          }
          out.appendChild(card);
        });
      } catch (err) {
        out.innerHTML = `<span class="err-text">${escapeHtml(err.message)}</span>`;
      }
    });

    const qrBtn = document.getElementById('qrImportBtn');
    if (qrBtn) qrBtn.addEventListener('click', async () => {
      const raw = (document.getElementById('qrUrlInp').value || '').trim();
      const chk = window.GoldUniversity.validateQrImportUrl(raw);
      if (!chk.ok) { C.showToast(chk.error, 'error'); return; }
      const res = await window.GoldBinaryDownloader.downloadAndArchiveDocument({ url: chk.url, title: 'مستند عبر QR', sourceName: 'QR Verified', expectedKind: 'auto', onUpdate: renderDlList });
      if (res.ok) await C.reloadVault();
      renderDlList();
      C.showToast(res.ok ? 'تم فحص وتنزيل مستند QR بنجاح ✓' : res.error, res.ok ? 'success' : 'error');
    });


  }

  function init(ctx) {
    C = ctx;
  }

  return {
    init,
    bindEvents,
    renderTrashVault,
    renderEncyclopediaTree,
    renderReadingProgressDashboard,
    renderLibraryBatchManager,
    renderDownloadList: () => renderDlList(),
    importMultipleFilesList: (filesArr, openFirst = false) => importMultipleFilesList(filesArr, openFirst)
  };
})();
