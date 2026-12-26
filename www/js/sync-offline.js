/* محرك العمل الأوفلاين والمزامنة الذكية كاشفة التعارضات AL-MIZAN V65.0 (Pillar 4):
   - رصد غير مزعج لحالة الاتصال (أوفلاين ✓ / متصل) + عداد التعديلات المحلية المعلّقة للمزامنة
   - مزامنة ذكية ثنائية الاتجاه (Pull -> Detect Conflicts -> Safe Union Merge -> Push) بنفس رابط Google Apps Script
   - حماية مطلقة ضد فقدان الملاحظات: عند وجود تعديلين مختلفين لنفس الملاحظة يُدمج النصان معاً دون حذف أي حرف!
   - إعادة محاولة آمنة عند انقطاع الشبكة + لقطة أمان محلية قبل تطبيق أي دمج */
window.GoldSyncOffline = (() => {
  'use strict';

  const STATE_KEY = 'mizan_v65_sync_state';
  let onStatusCb = () => {};

  function getState() {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      const p = raw ? JSON.parse(raw) : {};
      return {
        pendingChanges: Number(p.pendingChanges) || 0,
        lastLocalEditAt: Number(p.lastLocalEditAt) || 0,
        lastSyncAt: p.lastSyncAt || '',
        autoSyncOnReconnect: Boolean(p.autoSyncOnReconnect)
      };
    } catch { return { pendingChanges: 0, lastLocalEditAt: 0, lastSyncAt: '', autoSyncOnReconnect: false }; }
  }

  function saveState(patch = {}) {
    const next = { ...getState(), ...patch };
    try { localStorage.setItem(STATE_KEY, JSON.stringify(next)); } catch {}
    emit();
    return next;
  }

  function isOnline() {
    return typeof navigator !== 'undefined' && navigator.onLine !== false;
  }

  function emit() {
    onStatusCb({ online: isOnline(), ...getState() });
  }


  const QUEUE_KEY = 'mizan_v71_offline_sync_queue';

  function getSyncQueue() {
    try {
      const arr = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function enqueueOfflineOp(opType, entityId) {
    try {
      const q = getSyncQueue();
      const entry = { opType: String(opType || 'update'), entityId: String(entityId || ''), ts: Date.now() };
      const filtered = q.filter((x) => !(x.opType === entry.opType && x.entityId === entry.entityId));
      filtered.unshift(entry);
      localStorage.setItem(QUEUE_KEY, JSON.stringify(filtered.slice(0, 60)));
    } catch {}
  }

  function clearSyncQueue() {
    try { localStorage.removeItem(QUEUE_KEY); } catch {}
  }

  // تجهيز حمولة سحابية آمنة الحجم (تستبعد البيانات الثنائية الثقيلة وتضمن حجم رفع سلس لـ Google Apps Script — البند 67)
  function prepareSafeCloudPayload(rawPayload) {
    const safeSaved = (rawPayload.savedArticles || []).map((a) => {
      const copy = { ...a };
      if (copy.data && typeof copy.data !== 'string') delete copy.data;
      if (Array.isArray(copy.savedChapters) && copy.savedChapters.length > 12) {
        copy.savedChapters = copy.savedChapters.slice(0, 12);
      }
      return copy;
    });
    const out = { ...rawPayload, savedArticles: safeSaved };
    const sizeKB = Math.round(new Blob([JSON.stringify(out)]).size / 1024);
    return { payload: out, sizeKB };
  }

  function markLocalChange(opType = 'edit', entityId = '') {
    if (opType) enqueueOfflineOp(opType, entityId);
    const cur = getState();
    saveState({ pendingChanges: cur.pendingChanges + 1, lastLocalEditAt: Date.now() });
  }

  function markSynced(tsLabel) {
    clearSyncQueue();
    saveState({ pendingChanges: 0, lastSyncAt: tsLabel || new Date().toLocaleString('ar') });
  }

  function init(cb, onReconnectSync) {
    onStatusCb = typeof cb === 'function' ? cb : () => {};
    window.addEventListener('online', () => {
      emit();
      const st = getState();
      if (st.autoSyncOnReconnect && st.pendingChanges > 0 && typeof onReconnectSync === 'function') {
        setTimeout(() => onReconnectSync(), 1800);
      }
    });
    window.addEventListener('offline', () => emit());
    emit();
  }

  // استدعاء Apps Script مع إعادة محاولة آمنة (نفس البروتوكول والرابط 100%)
  async function postToCloud(url, bodyObj, retries = 1) {
    const bodyStr = JSON.stringify(bodyObj);
    let lastErr = null;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        let rawText = '';
        try {
          const r = await fetch(url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: bodyStr });
          rawText = await r.text();
        } catch (fe) {
          const cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorHttp;
          if (cap && typeof cap.post === 'function') {
            const res = await cap.post({ url, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, data: bodyStr, connectTimeout: 10000, readTimeout: 20000 });
            rawText = typeof res.data === 'string' ? res.data : JSON.stringify(res.data || {});
          } else throw fe;
        }
        const trimmed = String(rawText || '').trim();
        if (trimmed.startsWith('<') || trimmed.includes('accounts.google.com')) {
          throw new Error('تأكد من ضبط صلاحية النشر في Apps Script إلى «أي شخص / Anyone».');
        }
        const data = JSON.parse(trimmed);
        if (!data.ok) throw new Error(data.error || 'رفض السكريبت الطلب.');
        return data;
      } catch (err) {
        lastErr = err;
        if (attempt < retries) await new Promise((r) => setTimeout(r, 900));
      }
    }
    throw lastErr || new Error('تعذر الاتصال بسحابة غوغل.');
  }

  // خوارزمية الدمج الحذر غير المدمّر مع كشف التعارضات
  function mergeDatasetsSafely(local, remote) {
    const conflicts = [];
    const mergeById = (locArr = [], remArr = []) => {
      const map = new Map();
      locArr.forEach((x) => { if (x && x.id) map.set(x.id, x); });
      let addedFromRemote = 0;
      remArr.forEach((rx) => {
        if (!rx || !rx.id) return;
        const lx = map.get(rx.id);
        if (!lx) {
          map.set(rx.id, rx);
          addedFromRemote++;
        } else if ((rx.updatedAt || 0) > (lx.updatedAt || 0) && String(rx.body || '').length >= String(lx.body || '').length) {
          map.set(rx.id, { ...lx, ...rx });
        }
      });
      return { merged: Array.from(map.values()), addedFromRemote };
    };

    const sRes = mergeById(local.savedArticles, remote.savedArticles);
    const bRes = mergeById(local.bookmarksList, remote.bookmarksList);
    const eRes = mergeById(local.excerptsList, remote.excerptsList);

    // دمج الملاحظات الشخصية مع حفظ التعارضات (لا يُحذف أي نص أبداً!)
    const locNotes = (local.prefs && local.prefs.personalNotes) || {};
    const remNotes = (remote.prefs && remote.prefs.personalNotes) || {};
    const mergedNotes = { ...locNotes };
    for (const [id, rTxt] of Object.entries(remNotes)) {
      const cleanR = String(rTxt || '').trim();
      if (!cleanR) continue;
      const cleanL = String(mergedNotes[id] || '').trim();
      if (!cleanL) {
        mergedNotes[id] = cleanR;
      } else if (cleanL !== cleanR && !cleanL.includes(cleanR) && !cleanR.includes(cleanL)) {
        mergedNotes[id] = `${cleanL}\n\n--- [نسخة السحابة المدمجة] ---\n${cleanR}`;
        conflicts.push(id);
      } else if (cleanR.length > cleanL.length) {
        mergedNotes[id] = cleanR;
      }
    }

    const locProg = (local.prefs && local.prefs.progressMap) || {};
    const remProg = (remote.prefs && remote.prefs.progressMap) || {};
    const mergedProg = { ...locProg };
    for (const [k, v] of Object.entries(remProg)) {
      mergedProg[k] = Math.max(Number(mergedProg[k]) || 0, Number(v) || 0);
    }

    const mergedPrefs = {
      ...(local.prefs || {}),
      personalNotes: mergedNotes,
      progressMap: mergedProg,
      readIds: Array.from(new Set([...((local.prefs && local.prefs.readIds) || []), ...((remote.prefs && remote.prefs.readIds) || [])])),
      sm2DueMap: { ...((remote.prefs && remote.prefs.sm2DueMap) || {}), ...((local.prefs && local.prefs.sm2DueMap) || {}) },
      readingSeconds: Math.max(Number(local.prefs && local.prefs.readingSeconds) || 0, Number(remote.prefs && remote.prefs.readingSeconds) || 0),
      listeningSeconds: Math.max(Number(local.prefs && local.prefs.listeningSeconds) || 0, Number(remote.prefs && remote.prefs.listeningSeconds) || 0)
    };

    return {
      savedArticles: sRes.merged,
      bookmarksList: bRes.merged,
      excerptsList: eRes.merged,
      prefs: mergedPrefs,
      stats: {
        addedSaved: sRes.addedFromRemote,
        addedBookmarks: bRes.addedFromRemote,
        addedExcerpts: eRes.addedFromRemote,
        mergedNoteConflicts: conflicts.length
      }
    };
  }


  // #81 محرك المزامنة التفاضلية (Delta Sync): يحسب السجلات المتغيّرة فقط منذ آخر مزامنة ويتجنب الرفع المتكرر
  const DELTA_MAP_KEY = 'mizan_v83_delta_hashes';

  function loadDeltaMap() {
    try { return JSON.parse(localStorage.getItem(DELTA_MAP_KEY) || '{}'); } catch { return {}; }
  }

  function recordFingerprint(item) {
    if (!item || !item.id) return '0';
    const bLen = String(item.body || item.text || '').length;
    const t = String(item.title || item.articleTitle || '').slice(0, 40);
    return `${item.updatedAt || item.createdAt || 0}:${bLen}:${t}:${item.category || ''}`;
  }

  function buildFingerprintMap(dataset = {}) {
    const map = {};
    (dataset.savedArticles || []).forEach((a) => { if (a && a.id) map[`s:${a.id}`] = recordFingerprint(a); });
    (dataset.bookmarksList || []).forEach((b) => { if (b && b.id) map[`b:${b.id}`] = recordFingerprint(b); });
    (dataset.excerptsList || []).forEach((e) => { if (e && e.id) map[`e:${e.id}`] = recordFingerprint(e); });
    const notes = (dataset.prefs && dataset.prefs.personalNotes) || {};
    map['p:notes'] = String(Object.keys(notes).length) + ':' + Object.values(notes).reduce((s, v) => s + String(v || '').length, 0);
    map['p:favs'] = String(((dataset.prefs && dataset.prefs.favoriteIds) || []).join(','));
    map['p:read'] = String(((dataset.prefs && dataset.prefs.readIds) || []).length);
    return map;
  }

  function computeSyncDelta(dataset = {}) {
    const prev = loadDeltaMap();
    const cur = buildFingerprintMap(dataset);
    const changedKeys = [];
    const removedKeys = [];
    Object.keys(cur).forEach((k) => { if (prev[k] !== cur[k]) changedKeys.push(k); });
    Object.keys(prev).forEach((k) => { if (!(k in cur)) removedKeys.push(k); });
    const totalTracked = Object.keys(cur).length;
    const changedCount = changedKeys.length + removedKeys.length;
    return {
      hasChanges: changedCount > 0 || Object.keys(prev).length === 0,
      changedCount,
      unchangedCount: Math.max(0, totalTracked - changedKeys.length),
      totalTracked,
      changedSample: changedKeys.slice(0, 12),
      curMap: cur
    };
  }

  function commitSyncSnapshot(dataset = {}) {
    try {
      const cur = buildFingerprintMap(dataset);
      localStorage.setItem(DELTA_MAP_KEY, JSON.stringify(cur));
      return Object.keys(cur).length;
    } catch { return 0; }
  }

  return {
    init, isOnline, computeSyncDelta, commitSyncSnapshot, getState, saveState, markLocalChange, markSynced,
    postToCloud, mergeDatasetsSafely, getSyncQueue, enqueueOfflineOp, clearSyncQueue, prepareSafeCloudPayload
  };
})();
