/* وحدة تحكم الاستوديو والتجربة والودجات والأيقونة الخارجية AL-MIZAN V81.0 (مفصولة من app.js) */
window.GoldUIStudio = (() => {
  'use strict';

  const { STORES, escapeHtml, smartClip, formatArabicDuration } = window.GoldCore;
  let C = null;

  // ==================== NEON TITAN v4.0: مركز الصوت والإشعارات والاهتزاز والودجات والأيقونة الخارجية و3D ====================
  function computeWidgetSnapshot() {
    const essays = C.getBuiltInEssays();
    const readIds = new Set(C.getPrefs().readIds || []);
    const done = essays.filter((e) => readIds.has(e.id)).length;
    const masteryPct = essays.length ? Math.round((done / essays.length) * 100) : 0;
    const dueSm2 = C.getExcerpts().filter((ex) => !(C.getPrefs().sm2DueMap && C.getPrefs().sm2DueMap[ex.id]) || C.getPrefs().sm2DueMap[ex.id] <= Date.now()).length;
    const totSec = (Number(C.getPrefs().readingSeconds) || 0) + (Number(C.getPrefs().listeningSeconds) || 0);
    const recs = window.GoldIntel ? window.GoldIntel.computeSmartRecommendations({ disciplines: window.GoldAcademic.ACADEMIC_DISCIPLINES, essays, prefs: C.getPrefs(), excerptsList: C.getExcerpts() }) : [];
    return {
      masteryPct,
      savedCount: C.getSaved().length,
      dueSm2,
      learnTime: formatArabicDuration(totSec),
      nextTitle: (recs[0] && recs[0].title) || 'افتح الميزان لمتابعة أبحاثك ومراجعتك'
    };
  }

  function updateHomeKpiStrip() {
    const tr = document.getElementById('homeTotalRefsVal');
    if (tr) tr.textContent = String(C.getBuiltInEssays().length + C.getSaved().length);
    const dl = document.getElementById('homeDlIndexedVal');
    const fl = document.getElementById('homeFailedDlVal');
    if (window.GoldBinaryDownloader) {
      const jobs = window.GoldBinaryDownloader.loadJobs();
      if (dl) dl.textContent = String(jobs.filter((j) => j.status === 'Indexed' || j.status === 'Downloaded').length);
      if (fl) fl.textContent = String(jobs.filter((j) => j.status === 'Failed' || j.status === 'Downloading' || j.status === 'Pending').length);
    }
    const lbSel = document.getElementById('learnBookSel');
    if (lbSel) {
      const curV = lbSel.value;
      const pool = [...C.getSaved(), ...C.getBuiltInEssays().slice(0, 15)];
      lbSel.innerHTML = pool.map((a) => `<option value="${escapeHtml(a.id)}">${escapeHtml(smartClip(a.title, 44))}</option>`).join('');
      if (curV) lbSel.value = curV;
    }
    const rf = document.getElementById('homeRawFilesVal');
    if (rf) {
      window.GoldCore.getAll(STORES.RAW_FILES).then((arr) => { rf.textContent = String((arr || []).length); }).catch(() => {});
    }
  }

  function refreshWidgetsAndPreview(pushNative = false) {
    updateHomeKpiStrip();
    if (!window.GoldStudio) return;
    const snap = computeWidgetSnapshot();
    const pBox = document.getElementById('widgetLivePreviewBox');
    if (pBox) pBox.innerHTML = window.GoldStudio.renderWidgetPreviewHtml(snap);
    if (pushNative) {
      window.GoldStudio.syncAndroidWidgets(snap).then((res) => {
        const st = document.getElementById('widgetSyncStatus');
        if (st && res) {
          st.textContent = res.mode === 'web_preview'
            ? 'تم حفظ تخصيص الودجات (المزامنة الفورية مع شاشة الهاتف تعمل داخل تطبيق أندرويد APK).'
            : `✓ تمت مزامنة الودجات مع الشاشة الرئيسية (${res.activeInstances || 0} ودجت نشطة)`;
        }
      }).catch(() => {});
    }
  }

  function renderCustomPresetsList() {
    const box = document.getElementById('customPresetsList');
    if (!box || !window.GoldStudio) return;
    const list = window.GoldStudio.getCustomPresets();
    box.innerHTML = '';
    if (!list.length) {
      box.innerHTML = '<p class="muted-sm">لا توجد سمات مخصصة محفوظة بعد — اختر ألوانك واضغط «حفظ كسمة مخصصة +».</p>';
      return;
    }
    list.forEach((pr) => {
      const row = document.createElement('div'); row.className = 'snap-row';
      row.innerHTML = `<strong style="font-size:0.8rem; flex:1; min-width:0;">${escapeHtml(pr.name)}</strong><div style="display:flex; gap:4px; flex-shrink:0;"><button type="button" class="btn-gold btn-xs pr-apply">تطبيق</button><button type="button" class="btn-secondary btn-xs pr-dup">نسخ</button><button type="button" class="btn-secondary btn-xs pr-ren">اسم</button><button type="button" class="btn-link pr-del" style="color:var(--danger);">✕</button></div>`;
      row.querySelector('.pr-apply').addEventListener('click', () => {
        window.GoldStudio.saveConfig({ ...pr.cfg });
        renderStudioAndExperienceForms();
        C.showToast(`تم تطبيق سمة: ${pr.name} ✓`, 'success');
      });
      row.querySelector('.pr-dup').addEventListener('click', () => {
        window.GoldStudio.duplicateCustomPreset(pr.id);
        renderCustomPresetsList();
        C.showToast('تم تكرار السمة ✓', 'info');
      });
      row.querySelector('.pr-ren').addEventListener('click', async () => {
        const nm = await C.openCustomDialog({ title: 'إعادة تسمية السمة', inputs: [{ placeholder: 'الاسم الجديد...', value: pr.name }], okLabel: 'حفظ الاسم' });
        if (nm) { window.GoldStudio.renameCustomPreset(pr.id, nm); renderCustomPresetsList(); }
      });
      row.querySelector('.pr-del').addEventListener('click', async () => {
        const ok = await C.openCustomDialog({ title: 'حذف السمة المخصصة؟', message: `سيُحذف النمط «${pr.name}» نهائياً.`, okLabel: 'حذف', danger: true });
        if (ok) { window.GoldStudio.deleteCustomPreset(pr.id); renderCustomPresetsList(); }
      });
      box.appendChild(row);
    });
  }

  function renderLauncherIconsGrid() {
    const box = document.getElementById('launcherIconsGrid');
    if (!box || !window.GoldStudio) return;
    const cfg = window.GoldStudio.getConfig();
    box.innerHTML = '';
    window.GoldStudio.LAUNCHER_ICONS.forEach((ic) => {
      const act = (cfg.activeLauncherAlias || 'AliasIcon01') === ic.alias;
      const b = document.createElement('button'); b.type = 'button'; b.className = `icon-card ${act ? 'active' : ''}`;
      b.innerHTML = `<img src="./icons/${ic.file}" alt="${escapeHtml(ic.name)}" loading="lazy" /><strong>${escapeHtml(ic.name)}</strong><span>${act ? '✓ مفعّلة في اللانشر' : ic.style}</span>`;
      b.addEventListener('click', async () => {
        const ok = await C.openCustomDialog({
          title: 'تغيير أيقونة التطبيق الخارجية؟',
          message: `سيتم تبديل أيقونة «الميزان» على شاشة هاتفك الرئيسية إلى «${ic.name}». قد يغلق اللانشر التطبيق لثوانٍ أثناء تحديث الأيقونة.`,
          okLabel: 'تبديل الأيقونة ✓'
        });
        if (!ok) return;
        try {
          const res = await window.GoldStudio.switchExternalLauncherIcon(ic.alias);
          C.getPrefs().selectedIcon = ic.file; C.savePrefs(); C.applyTypographyFast(); C.renderLookGrids(); renderLauncherIconsGrid();
          const st = document.getElementById('launcherIconStatus');
          if (st) st.textContent = (res && res.note) || 'تم التبديل ✓';
          C.showToast((res && res.note) || 'تم تبديل الأيقونة الخارجية ✓', 'success');
        } catch (err) {
          C.showToast(err.message || 'تعذر تبديل الأيقونة الخارجية', 'error');
        }
      });
      box.appendChild(b);
    });
  }

  function renderStudioAndExperienceForms() {
    if (window.GoldStudio) {
      const sc = window.GoldStudio.getConfig();
      const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
      const setC = (id, v) => { const el = document.getElementById(id); if (el) el.checked = Boolean(v); };
      setV('studioVisualStyleSel', sc.visualStyle);
      setC('studioCustomColorsChk', sc.customColorsOn);
      setV('clrAccentInp', sc.accentColor);
      setV('clrBgInp', sc.bgColor);
      setV('clrSurfaceInp', sc.surfaceColor);
      setV('clrTextInp', sc.textColor);
      setV('clrBorderInp', sc.borderColor);
      setV('studioRadiusSlider', sc.radiusPx);
      const rv = document.getElementById('studioRadiusVal'); if (rv) rv.textContent = String(sc.radiusPx);
      setV('studioShadowSel', sc.shadowLevel);
      setV('studio3dModeSel', sc.mode3d);
      setV('studioMotionStyleSel', sc.motionStyle);
      setV('studioMotionSpeedSel', sc.motionSpeed);
      setC('studioMotionOnChk', sc.motionEnabled);
      setC('studioSwipeNavChk', sc.swipeNavOn);
      setC('studioTiltChk', sc.tiltOn);
      setV('widgetThemeSel', sc.widgetTheme);
      setV('widgetAlphaSlider', sc.widgetAlpha);
      const wa = document.getElementById('widgetAlphaVal'); if (wa) wa.textContent = `${sc.widgetAlpha}%`;
      setC('widgetShowStatsChk', sc.widgetShowStats);
      renderCustomPresetsList();
      renderLauncherIconsGrid();
      refreshWidgetsAndPreview(false);
    }
    if (window.GoldExperience) {
      const ep = window.GoldExperience.getPrefs();
      const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
      const setC = (id, v) => { const el = document.getElementById(id); if (el) el.checked = Boolean(v); };
      setC('expSoundMasterChk', ep.soundMaster);
      setC('expSoundTapChk', ep.soundTap);
      setC('expSoundSuccessChk', ep.soundSuccess);
      setC('expSoundErrorChk', ep.soundError);
      setC('expSoundNotifChk', ep.soundNotif);
      setV('expSoundToneSel', ep.soundTone);
      setV('expSoundRepeatSel', String(ep.soundRepeat || 1));
      setV('expSoundVolSlider', Math.round((Number(ep.soundVolume) || 0.72) * 100));
      const vv = document.getElementById('expSoundVolVal'); if (vv) vv.textContent = `${Math.round((Number(ep.soundVolume) || 0.72) * 100)}%`;
      const cl = document.getElementById('customToneStatusLbl');
      if (cl) cl.textContent = ep.useCustomTone && ep.customToneName ? `النغمة المخصصة النشطة: ${ep.customToneName}` : 'تُستخدم نغمات التطبيق المدمجة عالية النقاء.';

      setC('expNotifMasterChk', ep.notifMaster);
      setC('expNotifStudyChk', ep.notifStudy);
      setC('expNotifSm2Chk', ep.notifSm2);
      setC('expNotifAlertsChk', ep.notifAlerts);
      setC('expNotifVibChk', ep.notifVibrate);
      setV('expNotifTimeInp', `${String(ep.notifHour || 20).padStart(2, '0')}:${String(ep.notifMinute || 0).padStart(2, '0')}`);

      setC('expVibMasterChk', ep.vibMaster);
      setC('expVibTapChk', ep.vibTap);
      setC('expVibNotifChk', ep.vibNotif);
      setC('expVibAlertChk', ep.vibAlert);
      setV('expVibPatternSel', ep.vibPattern);
      setV('expVibIntSlider', ep.vibIntensity);
      const vi = document.getElementById('expVibIntVal'); if (vi) vi.textContent = `${ep.vibIntensity}%`;

      window.GoldExperience.getVibrationCapabilities().then((cap) => {
        const b = document.getElementById('vibCapBadge');
        if (b) b.textContent = !cap.hasVibrator ? 'لا يوجد محرك اهتزاز' : (cap.hasAmplitudeControl ? 'يدعم الشدة والأنماط ✓' : 'يدعم الأنماط ✓');
        const sl = document.getElementById('expVibIntSlider');
        if (sl && !cap.hasAmplitudeControl && window.GoldExperience.isNativeAndroid()) sl.disabled = true;
      }).catch(() => {});

      window.GoldExperience.checkNotificationPermission().then((st) => {
        const el = document.getElementById('notifPermStatus');
        if (el) el.textContent = st.granted ? '✓ إذن الإشعارات مفعّل وجاهز للعمل بالخلفية' : '⚠️ إذن الإشعارات غير ممنوح بعد — اضغط «تفعيل الإذن» أو افتح إعدادات أندرويد.';
      }).catch(() => {});
    }
  }

  function handleDeepLinkRoute(route) {
    if (!route) return;
    if (route === 'search') C.switchTab('search');
    else if (route === 'library') C.switchTab('library');
    else if (route === 'sections') C.switchTab('sections');
    else if (route === 'sm2') C.runShortcutById('sm2');
    else if (route === 'gloss' || route === 'calc') C.runShortcutById('gloss');
    else if (route === 'share') { C.switchTab('library'); if (C.switchLibrarySubTab) C.switchLibrarySubTab('sync'); }
    else if (route === 'quiz') {
      C.switchTab('library');
      const det = document.getElementById('libQuizDetails');
      if (det) { det.open = true; det.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    }
  }



  function bindEvents() {
    // استجابة صوتية/لمسية خفيفة على نقرات الأزرار (تعمل فقط عندما يفعّلها المستخدم في الإعدادات — منع التداخل مضمون بـ 75ms)
    document.addEventListener('click', (e) => {
      if (!window.GoldExperience) return;
      const btn = e.target && e.target.closest ? e.target.closest('button, summary, .sec-tile, .cont-item, .f-chip, .sc-btn') : null;
      if (!btn || btn.disabled) return;
      if (btn.id === 'testUiSoundBtn' || btn.id === 'testSysToneBtn' || btn.id === 'testVibNowBtn') return;
      window.GoldExperience.playSound('tap');
      window.GoldExperience.vibrate('tap');
    }, { passive: true });

    // فحص مسار الفتح القادم من الإشعار أو الودجت عند العودة للتطبيق من الخلفية (Resume Deep-Link!)
    const checkPendingDeepLink = () => {
      if (!window.GoldExperience) return;
      window.GoldExperience.consumeLaunchRoute().then((rt) => { if (rt) handleDeepLinkRoute(rt); }).catch(() => {});
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkPendingDeepLink(); });
    try {
      const capApp2 = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
      if (capApp2 && typeof capApp2.addListener === 'function') {
        capApp2.addListener('appStateChange', ({ isActive }) => { if (isActive) checkPendingDeepLink(); });
      }
    } catch {}


    // ==================== ربط مركز التخصيص والصوت والإشعارات والاهتزاز والودجات و3D (V75.0) ====================
    const bindStudio = (id, evt, getter) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener(evt, () => { window.GoldStudio.saveConfig(getter(el)); renderStudioAndExperienceForms(); });
    };
    bindStudio('studioVisualStyleSel', 'change', (e) => ({ visualStyle: e.value }));
    bindStudio('studioCustomColorsChk', 'change', (e) => ({ customColorsOn: e.checked }));
    bindStudio('clrAccentInp', 'input', (e) => ({ customColorsOn: true, accentColor: e.value }));
    bindStudio('clrBgInp', 'input', (e) => ({ customColorsOn: true, bgColor: e.value }));
    bindStudio('clrSurfaceInp', 'input', (e) => ({ customColorsOn: true, surfaceColor: e.value }));
    bindStudio('clrTextInp', 'input', (e) => ({ customColorsOn: true, textColor: e.value }));
    bindStudio('clrBorderInp', 'input', (e) => ({ customColorsOn: true, borderColor: e.value }));
    bindStudio('studioRadiusSlider', 'input', (e) => ({ radiusPx: Number(e.value) }));
    bindStudio('studioShadowSel', 'change', (e) => ({ shadowLevel: e.value }));
    bindStudio('studio3dModeSel', 'change', (e) => ({ mode3d: e.value }));
    bindStudio('studioMotionStyleSel', 'change', (e) => ({ motionStyle: e.value }));
    bindStudio('studioMotionSpeedSel', 'change', (e) => ({ motionSpeed: e.value }));
    bindStudio('studioMotionOnChk', 'change', (e) => ({ motionEnabled: e.checked }));
    bindStudio('studioSwipeNavChk', 'change', (e) => ({ swipeNavOn: e.checked }));
    bindStudio('studioTiltChk', 'change', (e) => ({ tiltOn: e.checked }));
    bindStudio('widgetThemeSel', 'change', (e) => ({ widgetTheme: e.value }));
    bindStudio('widgetAlphaSlider', 'input', (e) => ({ widgetAlpha: Number(e.value) }));
    bindStudio('widgetShowStatsChk', 'change', (e) => ({ widgetShowStats: e.checked }));

    document.getElementById('saveCustomPresetBtn').addEventListener('click', async () => {
      const nm = await C.openCustomDialog({ title: 'حفظ سمة مخصصة جديدة', inputs: [{ placeholder: 'مثال: ذهبي داكن مريح' }], okLabel: 'حفظ السمة ✓' });
      if (!nm) return;
      window.GoldStudio.saveCustomPreset(nm);
      renderCustomPresetsList();
      C.showToast(`تم حفظ السمة «${nm}» ✓`, 'success');
    });
    document.getElementById('resetStudioBtn').addEventListener('click', () => {
      window.GoldStudio.resetStudioDefaults();
      renderStudioAndExperienceForms();
      C.showToast('تمت استعادة إعدادات الألوان و3D والحركة الافتراضية ✓', 'info');
    });
    document.getElementById('restoreDefaultLauncherBtn').addEventListener('click', async () => {
      const res = await window.GoldStudio.switchExternalLauncherIcon('AliasIcon01');
      C.getPrefs().selectedIcon = 'icon-01.png'; C.savePrefs(); C.applyTypographyFast(); C.renderLookGrids(); renderLauncherIconsGrid();
      C.showToast((res && res.note) || 'تمت استعادة الأيقونة الأصلية ✓', 'success');
    });
    document.getElementById('customIconFileInp').addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        await window.GoldStudio.importCustomIconFile(f);
        C.showToast('تم اعتماد الأيقونة الداخلية المخصصة بنجاح ✓', 'success');
      } catch (err) { C.showToast(err.message, 'error'); }
      e.target.value = '';
    });
    document.getElementById('syncWidgetsNowBtn').addEventListener('click', () => {
      refreshWidgetsAndPreview(true);
      C.showToast('جاري تحديث ومزامنة الودجات مع الشاشة الرئيسية ✓', 'success');
    });

    const bindExp = (id, evt, getter) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener(evt, () => { window.GoldExperience.savePrefs(getter(el)); renderStudioAndExperienceForms(); });
    };
    bindExp('expSoundMasterChk', 'change', (e) => ({ soundMaster: e.checked }));
    bindExp('expSoundTapChk', 'change', (e) => ({ soundTap: e.checked }));
    bindExp('expSoundSuccessChk', 'change', (e) => ({ soundSuccess: e.checked }));
    bindExp('expSoundErrorChk', 'change', (e) => ({ soundError: e.checked }));
    bindExp('expSoundNotifChk', 'change', (e) => ({ soundNotif: e.checked }));
    bindExp('expSoundToneSel', 'change', (e) => { window.GoldExperience.playSound('notif', e.value); return { soundTone: e.value, useCustomTone: false }; });
    bindExp('expSoundRepeatSel', 'change', (e) => ({ soundRepeat: Number(e.value) || 1 }));
    bindExp('expSoundVolSlider', 'input', (e) => ({ soundVolume: Number(e.value) / 100 }));

    document.getElementById('testUiSoundBtn').addEventListener('click', () => window.GoldExperience.playSound('notif', document.getElementById('expSoundToneSel').value));
    document.getElementById('testSysToneBtn').addEventListener('click', async () => {
      try { await window.GoldExperience.playNativeSystemTone('notification'); C.showToast('تم تشغيل نغمة النظام ✓', 'info'); }
      catch (err) { C.showToast(err.message, 'error'); }
    });
    document.getElementById('customToneFileInp').addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const nm = await window.GoldExperience.importCustomToneFile(f);
        renderStudioAndExperienceForms();
        await window.GoldExperience.playSound('notif');
        C.showToast(`تم حفظ وتفعيل النغمة: ${nm} ✓`, 'success');
      } catch (err) { C.showToast(err.message, 'error'); }
      e.target.value = '';
    });
    document.getElementById('checkAudioDiagBtn').addEventListener('click', async () => {
      const st = await window.GoldExperience.getDeviceAudioDiagnostics();
      const box = document.getElementById('audioDiagBox');
      const modeAr = { normal: 'عادي (صوت مفعّل)', vibrate: 'اهتزاز فقط', silent: 'صامت بالنظام', web_browser: 'متصفح ويب' }[st.ringerMode] || st.ringerMode;
      const warn = (st.ringerMode === 'silent' || st.dndActive) ? ' — تنبيه: النظام في وضع صامت/عدم إزعاج ولن تُسمع الإشعارات حتى تغيير وضع الجهاز.' : '';
      if (box) box.textContent = `الوضع: ${modeAr} • الوسائط: ${st.musicVolumePct}% • الإشعارات: ${st.notifVolumePct}% • سماعة/بلوتوث: ${st.headsetOrBluetooth ? 'متصل' : 'لا'}${warn}`;
    });

    bindExp('expNotifMasterChk', 'change', (e) => ({ notifMaster: e.checked }));
    bindExp('expNotifStudyChk', 'change', (e) => ({ notifStudy: e.checked }));
    bindExp('expNotifSm2Chk', 'change', (e) => ({ notifSm2: e.checked }));
    bindExp('expNotifAlertsChk', 'change', (e) => ({ notifAlerts: e.checked }));
    bindExp('expNotifVibChk', 'change', (e) => ({ notifVibrate: e.checked }));

    document.getElementById('reqNotifPermBtn').addEventListener('click', async () => {
      const res = await window.GoldExperience.requestNotificationPermission();
      renderStudioAndExperienceForms();
      C.showToast(res && res.granted ? 'تم منح إذن الإشعارات بنجاح ✓' : 'لم يُمنح الإذن — يمكنك تفعيله من إعدادات أندرويد.', res && res.granted ? 'success' : 'warning');
    });
    document.getElementById('saveNotifScheduleBtn').addEventListener('click', async () => {
      const val = (document.getElementById('expNotifTimeInp').value || '20:00').split(':');
      window.GoldExperience.savePrefs({ notifHour: Number(val[0]) || 20, notifMinute: Number(val[1]) || 0 });
      await window.GoldExperience.syncDailyReminderSchedule();
      C.showToast(`تم حفظ وجدولة التذكير اليومي الساعة ${val[0]}:${val[1]} ✓`, 'success');
    });
    document.getElementById('sendTestNotifBtn').addEventListener('click', async () => {
      await window.GoldExperience.sendTestNotification('study');
      C.showToast('تم إرسال الإشعار التجريبي ✓', 'success');
    });
    document.getElementById('openSysNotifBtn').addEventListener('click', async () => {
      const r = await window.GoldExperience.openSystemNotificationSettings();
      if (!r || !r.ok) C.showToast('افتح إعدادات الإشعارات من إعدادات النظام على جهازك.', 'info');
    });

    bindExp('expVibMasterChk', 'change', (e) => ({ vibMaster: e.checked }));
    bindExp('expVibTapChk', 'change', (e) => ({ vibTap: e.checked }));
    bindExp('expVibNotifChk', 'change', (e) => ({ vibNotif: e.checked }));
    bindExp('expVibAlertChk', 'change', (e) => ({ vibAlert: e.checked }));
    bindExp('expVibPatternSel', 'change', (e) => { window.GoldExperience.vibrate('tap', e.value); return { vibPattern: e.value }; });
    bindExp('expVibIntSlider', 'input', (e) => ({ vibIntensity: Number(e.value) }));

    document.getElementById('testVibNowBtn').addEventListener('click', async () => {
      const ok = await window.GoldExperience.vibrate('tap', document.getElementById('expVibPatternSel').value);
      C.showToast(ok ? 'تم اختبار الاهتزاز ✓' : 'الجهاز الحالي لا يدعم الاهتزاز أو المتصفح يمنعه.', ok ? 'success' : 'warning');
    });
    document.getElementById('resetExpAudioVibBtn').addEventListener('click', () => {
      window.GoldExperience.resetDefaults();
      renderStudioAndExperienceForms();
      C.showToast('تمت استعادة إعدادات الصوت والإشعارات والاهتزاز الافتراضية ✓', 'info');
    });


  }

  function init(ctx) {
    C = ctx;
  }

  return {
    init,
    bindEvents,
    computeWidgetSnapshot,
    updateHomeKpiStrip,
    refreshWidgetsAndPreview,
    renderCustomPresetsList,
    renderLauncherIconsGrid,
    renderStudioAndExperienceForms,
    handleDeepLinkRoute
  };
})();
