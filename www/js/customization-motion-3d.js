/* مركز التخصيص الشامل ومحرك الحركة و3D والودجات والأيقونة الخارجية AL-MIZAN V75.0 (NEON TITAN v4.0):
   - تخصيص شامل للألوان (رئيسي / خلفية / بطاقات / نص / حدود) + حفظ/تكرار/إعادة تسمية/حذف/تصدير سمات مخصصة
   - 6 أنماط تصميمية: Sovereign Elegant • Modern Minimal • Glassmorphism Lite • Neumorphism • Material You • 3D Executive
   - تخصيص الأشكال (انحناء الزوايا، عمق الظلال، سماكة الحدود) + محرك 3D مع إمالة لطيفة تحترم Reduce Motion
   - محرك انتقالات أفقية وعمودية + سحب أفقي للتنقل بين التبويبات الـ 4 + ضبط سرعة الحركة
   - تبديل أيقونة التطبيق الخارجية في Android Launcher فعلياً عبر Activity Aliases + استيراد أيقونة داخلية
   - تخصيص ومزامنة 3 ودجات حقيقية لشاشة أندرويد الرئيسية (Compact 2×1 / Medium 4×2 / Large 4×3) */
window.GoldStudio = (() => {
  'use strict';

  const STUDIO_KEY = 'mizan_v75_studio_cfg';
  const PRESETS_KEY = 'mizan_v75_custom_themes';
  const CUSTOM_ICON_KEY = 'mizan_v75_custom_app_icon';
  const { escapeHtml } = window.GoldCore;

  const VISUAL_STYLES = [
    { id: 'sovereign', name: 'تحريري فاخر (الافتراضي)' },
    { id: 'minimal', name: 'عصري هادئ (Minimal)' },
    { id: 'glass', name: 'زجاجي شفاف (Glass)' },
    { id: 'neumorph', name: 'ناعم بارز (Neumorphism)' },
    { id: 'material', name: 'ماتيريال عصري (Material You)' },
    { id: 'exec3d', name: 'تنفيذي ثلاثي الأبعاد (3D)' }
  ];

  const LAUNCHER_ICONS = [
    { alias: 'AliasIcon01', file: 'icon-01.png', name: 'الميزان الكحلي (الأصلي)', style: 'Classic' },
    { alias: 'AliasIcon02', file: 'icon-02.png', name: 'الميزان الزمردي', style: 'Premium' },
    { alias: 'AliasIcon03', file: 'icon-03.png', name: 'الميزان الذهبي 3D', style: '3D Gold' },
    { alias: 'AliasIcon04', file: 'icon-04.png', name: 'كتاب المعايير الداكن', style: 'Dark' },
    { alias: 'AliasIcon05', file: 'icon-05.png', name: 'الأكاديمي الأزرق', style: 'Modern' },
    { alias: 'AliasIcon06', file: 'icon-06.png', name: 'الموسوعة العنابية', style: 'Elegant' },
    { alias: 'AliasIcon07', file: 'icon-07.png', name: 'نمو الأرباح الفيروزي', style: 'Gradient' },
    { alias: 'AliasIcon08', file: 'icon-08.png', name: 'التحليل المالي الأخضر', style: 'Colorful' },
    { alias: 'AliasIcon09', file: 'icon-09.png', name: 'الأسواق النيلي', style: 'Minimal' },
    { alias: 'AliasIcon10', file: 'icon-10.png', name: 'أعمدة الاقتصاد الفولاذية', style: 'Pro' }
  ];

  const DEFAULT_STUDIO = {
    visualStyle: 'sovereign',
    customColorsOn: false,
    accentColor: '#C59B38',
    bgColor: '#F6F3EC',
    surfaceColor: '#FFFFFF',
    textColor: '#0F1B29',
    borderColor: '#DDD4C2',

    radiusPx: 16,
    shadowLevel: 'medium', // none | soft | medium | deep
    borderWidth: 1.5,

    mode3d: 'subtle', // off | subtle | rich
    tiltOn: true,

    motionEnabled: true,
    motionStyle: 'slide', // slide | fade | scale | none
    motionSpeed: 'normal', // fast | normal | smooth
    swipeNavOn: true,

    activeLauncherAlias: 'AliasIcon01',

    widgetTheme: 'navy', // navy | light | emerald | transparent
    widgetAlpha: 95,
    widgetShowStats: true
  };

  function nativeBridge() {
    return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.MizanExperience) || null;
  }

  function getConfig() {
    try { const p = { ...DEFAULT_STUDIO, ...JSON.parse(localStorage.getItem(STUDIO_KEY) || '{}') }; if (p.activeLauncherAlias === 'MainActivity') p.activeLauncherAlias = 'AliasIcon01'; return p; }
    catch { return { ...DEFAULT_STUDIO }; }
  }

  function saveConfig(patch = {}) {
    const next = { ...getConfig(), ...patch };
    try { localStorage.setItem(STUDIO_KEY, JSON.stringify(next)); } catch {}
    applyStudioToDom(next);
    return next;
  }

  function resetStudioDefaults() {
    try {
      localStorage.setItem(STUDIO_KEY, JSON.stringify({ ...DEFAULT_STUDIO }));
      localStorage.removeItem(CUSTOM_ICON_KEY);
    } catch {}
    applyStudioToDom({ ...DEFAULT_STUDIO });
    return { ...DEFAULT_STUDIO };
  }

  function getCustomPresets() {
    try {
      const arr = JSON.parse(localStorage.getItem(PRESETS_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function saveCustomPreset(name) {
    const clean = String(name || '').trim().slice(0, 32);
    if (!clean) return null;
    const cfg = getConfig();
    const list = getCustomPresets();
    const entry = {
      id: 'ct-' + Date.now(),
      name: clean,
      cfg: {
        visualStyle: cfg.visualStyle, customColorsOn: cfg.customColorsOn,
        accentColor: cfg.accentColor, bgColor: cfg.bgColor, surfaceColor: cfg.surfaceColor,
        textColor: cfg.textColor, borderColor: cfg.borderColor,
        radiusPx: cfg.radiusPx, shadowLevel: cfg.shadowLevel, mode3d: cfg.mode3d
      }
    };
    list.unshift(entry);
    try { localStorage.setItem(PRESETS_KEY, JSON.stringify(list.slice(0, 15))); } catch {}
    return entry;
  }

  function duplicateCustomPreset(id) {
    const list = getCustomPresets();
    const src = list.find((x) => x.id === id);
    if (!src) return null;
    const copy = { id: 'ct-' + Date.now(), name: `${src.name} (نسخة)`.slice(0, 34), cfg: { ...src.cfg } };
    list.unshift(copy);
    try { localStorage.setItem(PRESETS_KEY, JSON.stringify(list.slice(0, 15))); } catch {}
    return copy;
  }

  function renameCustomPreset(id, newName) {
    const clean = String(newName || '').trim().slice(0, 32);
    if (!clean) return false;
    const list = getCustomPresets().map((x) => (x.id === id ? { ...x, name: clean } : x));
    try { localStorage.setItem(PRESETS_KEY, JSON.stringify(list)); } catch {}
    return true;
  }

  function deleteCustomPreset(id) {
    const list = getCustomPresets().filter((x) => x.id !== id);
    try { localStorage.setItem(PRESETS_KEY, JSON.stringify(list)); } catch {}
    return true;
  }

  function applyStudioToDom(cfg = getConfig()) {
    const root = document.documentElement;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Visual Style Classes
    VISUAL_STYLES.forEach((s) => document.body.classList.remove(`vs-${s.id}`));
    document.body.classList.add(`vs-${cfg.visualStyle || 'sovereign'}`);

    // 2. 3D Depth Mode Classes
    document.body.classList.remove('d3-off', 'd3-subtle', 'd3-rich');
    document.body.classList.add(`d3-${reduced ? 'off' : (cfg.mode3d || 'subtle')}`);

    // 3. Motion Classes & Duration Token
    document.body.classList.remove('mot-slide', 'mot-fade', 'mot-scale', 'mot-none');
    const effMot = (!cfg.motionEnabled || reduced) ? 'none' : (cfg.motionStyle || 'slide');
    document.body.classList.add(`mot-${effMot}`);
    const msMap = { fast: '140ms', normal: '240ms', smooth: '360ms' };
    root.style.setProperty('--mot-dur', effMot === 'none' ? '1ms' : (msMap[cfg.motionSpeed] || '240ms'));

    // 4. Shape Tokens
    const rad = Math.max(6, Math.min(26, Number(cfg.radiusPx) || 16));
    root.style.setProperty('--radius-card', `${rad}px`);
    root.style.setProperty('--border-w', `${cfg.borderWidth || 1.5}px`);
    const shMap = {
      none: 'none',
      soft: '0 2px 8px rgba(13,27,42,0.06)',
      medium: '0 6px 18px rgba(13,27,42,0.10)',
      deep: '0 14px 32px rgba(13,27,42,0.18), 0 3px 0 rgba(197,155,56,0.22)'
    };
    root.style.setProperty('--shadow', shMap[cfg.shadowLevel] || shMap.medium);

    // 5. Custom Color Overrides (cleanly cleared when disabled so built-in 20 themes shine!)
    if (cfg.customColorsOn) {
      root.style.setProperty('--accent', cfg.accentColor || '#C59B38');
      root.style.setProperty('--bg', cfg.bgColor || '#F6F3EC');
      root.style.setProperty('--surface', cfg.surfaceColor || '#FFFFFF');
      root.style.setProperty('--text', cfg.textColor || '#0F1B29');
      root.style.setProperty('--border', cfg.borderColor || '#DDD4C2');
    } else {
      ['--accent', '--bg', '--surface', '--text', '--border'].forEach((v) => root.style.removeProperty(v));
    }

    // 6. Custom In-App Header Icon if user uploaded one
    const customImg = localStorage.getItem(CUSTOM_ICON_KEY);
    if (customImg) {
      const hdrImg = document.getElementById('hdrIconImg');
      if (hdrImg) hdrImg.src = customImg;
    }
  }

  // تأثير الإمالة ثلاثية الأبعاد اللطيفة والمحمية بالأداء (Interactive 3D Tilt — يحترم Reduce Motion)
  function init3DTiltDelegation() {
    let activeCard = null;
    document.addEventListener('pointermove', (e) => {
      const cfg = getConfig();
      if (!cfg.tiltOn || cfg.mode3d === 'off' || e.pointerType === 'touch') return;
      const card = e.target && e.target.closest ? e.target.closest('.sec-tile, .hero-brief') : null;
      if (activeCard && activeCard !== card) { activeCard.style.transform = ''; activeCard = null; }
      if (!card) return;
      activeCard = card;
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const y = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
      const maxDeg = cfg.mode3d === 'rich' ? 7 : 3.5;
      card.style.transform = `perspective(750px) rotateX(${(-y * maxDeg).toFixed(2)}deg) rotateY(${(x * maxDeg).toFixed(2)}deg) translateY(-2px)`;
    }, { passive: true });
    document.addEventListener('pointerleave', () => {
      if (activeCard) { activeCard.style.transform = ''; activeCard = null; }
    }, true);
  }

  // التنقل الأفقي بالسحب بين التبويبات الـ 4 (Conflict-Safe Swipe Navigation!)
  function initSwipeTabNavigation(getActiveTabIndex, onSwitchByIndex) {
    let sx = 0, sy = 0, tracking = false;
    const shell = document.querySelector('.app-shell');
    if (!shell) return;
    shell.addEventListener('touchstart', (e) => {
      const cfg = getConfig();
      if (!cfg.swipeNavOn || !e.touches || e.touches.length !== 1) return;
      if (e.target.closest('input, textarea, select, .chips-row, .shortcuts-bar, .reader-overlay, .modal-backdrop')) return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
    }, { passive: true });
    shell.addEventListener('touchend', (e) => {
      if (!tracking || !e.changedTouches || !e.changedTouches.length) return;
      tracking = false;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) < 76 || Math.abs(dy) > 48) return;
      const cur = getActiveTabIndex();
      // في RTL: السحب لليمين ينتقل للتبويب التالي، ولليسار للسابق
      const next = dx > 0 ? cur + 1 : cur - 1;
      if (next >= 0 && next <= 3) onSwitchByIndex(next, dx > 0 ? 'right' : 'left');
    }, { passive: true });
  }

  // استيراد أيقونة مخصصة من الجهاز مع فحص صارم للصيغة والأبعاد والقص المربع الآمن
  async function importCustomIconFile(file) {
    if (!file || !/^image\/(png|jpeg|webp)$/i.test(file.type || '')) {
      throw new Error('اختر صورة صالحة بصيغة PNG أو JPG أو WebP فقط.');
    }
    if (file.size > 2 * 1024 * 1024) throw new Error('حجم الصورة يتجاوز 2 MB.');
    const dataUrl = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(new Error('تعذر قراءة الصورة.'));
      fr.readAsDataURL(file);
    });
    const img = await new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('ملف الصورة معطوب.'));
      im.src = dataUrl;
    });
    if (img.width < 64 || img.height < 64) throw new Error('أبعاد الصورة صغيرة جداً (الحد الأدنى 64×64 بكسل).');
    const c = document.createElement('canvas');
    c.width = 160; c.height = 160;
    const ctx = c.getContext('2d');
    const side = Math.min(img.width, img.height);
    ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 160, 160);
    const out = c.toDataURL('image/png');
    try { localStorage.setItem(CUSTOM_ICON_KEY, out); } catch {}
    const hdrImg = document.getElementById('hdrIconImg');
    if (hdrImg) hdrImg.src = out;
    return out;
  }

  // تبديل أيقونة اللانشر الخارجية فعلياً عبر Android Activity Aliases!
  async function switchExternalLauncherIcon(alias) {
    const br = nativeBridge();
    saveConfig({ activeLauncherAlias: alias });
    if (br && typeof br.switchLauncherIcon === 'function') {
      return await br.switchLauncherIcon({ alias });
    }
    return {
      ok: true,
      alias,
      webFallback: true,
      note: 'تم حفظ اختيار الأيقونة (تبديل أيقونة الشاشة الرئيسية يعمل فعلياً داخل تطبيق أندرويد APK المثبّت).'
    };
  }

  async function syncAndroidWidgets(stats = {}) {
    const cfg = getConfig();
    const payload = {
      masteryPct: Number(stats.masteryPct) || 0,
      savedCount: Number(stats.savedCount) || 0,
      dueSm2: Number(stats.dueSm2) || 0,
      learnTime: String(stats.learnTime || '0 دقيقة'),
      nextTitle: String(stats.nextTitle || 'ابدأ جلستك البحثية في الميزان'),
      widgetTheme: cfg.widgetTheme || 'navy',
      widgetAlpha: Number(cfg.widgetAlpha) || 95,
      showStats: cfg.widgetShowStats !== false
    };
    const br = nativeBridge();
    if (br && typeof br.syncWidgetData === 'function') {
      try { return await br.syncWidgetData(payload); } catch {}
    }
    return { ok: true, activeInstances: 0, mode: 'web_preview' };
  }

  function renderWidgetPreviewHtml(stats = {}) {
    const cfg = getConfig();
    const bgMap = {
      navy: 'background:#0D1B2A; color:#FAF6EE; border-color:#C59B38;',
      light: 'background:#FAF6EE; color:#0D1B2A; border-color:#C59B38;',
      emerald: 'background:#0E4432; color:#FAF6EE; border-color:#E4B84E;',
      transparent: 'background:rgba(13,27,42,0.68); color:#FAF6EE; border-color:rgba(228,184,78,0.65);'
    };
    const st = bgMap[cfg.widgetTheme] || bgMap.navy;
    const op = Math.max(0.45, Math.min(1, (Number(cfg.widgetAlpha) || 95) / 100));
    const showSt = cfg.widgetShowStats !== false;
    return `
      <div class="widget-prev-card" style="${st} opacity:${op}; border-radius:var(--radius-card);">
        <div class="row-between" style="margin-bottom:4px;">
          <strong style="font-size:0.86rem;">الميزان المحاسبي • إتقان ${stats.masteryPct || 0}%</strong>
          <span style="font-size:0.68rem; padding:2px 7px; border-radius:999px; background:#C59B38; color:#0D1B2A; font-weight:800;">3 ودجات أندرويد</span>
        </div>
        ${showSt ? `<div style="font-size:0.74rem; opacity:0.86; margin-bottom:7px;">محفوظ: ${stats.savedCount || 0} • مستحق SM-2: ${stats.dueSm2 || 0} • تعلّم: ${escapeHtml(stats.learnTime || '0 دقيقة')}</div>` : ''}
        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:6px; text-align:center; font-size:0.72rem; font-weight:800;">
          <div style="padding:6px; border-radius:9px; background:#C59B38; color:#0D1B2A;">مراجعة SM-2</div>
          <div style="padding:6px; border-radius:9px; background:rgba(255,255,255,0.16);">بحث جوجل</div>
          <div style="padding:6px; border-radius:9px; background:rgba(255,255,255,0.16);">اختبار</div>
        </div>
      </div>`;
  }

  return {
    VISUAL_STYLES,
    LAUNCHER_ICONS,
    DEFAULT_STUDIO,
    getConfig,
    saveConfig,
    resetStudioDefaults,
    getCustomPresets,
    saveCustomPreset,
    duplicateCustomPreset,
    renameCustomPreset,
    deleteCustomPreset,
    applyStudioToDom,
    init3DTiltDelegation,
    initSwipeTabNavigation,
    importCustomIconFile,
    switchExternalLauncherIcon,
    syncAndroidWidgets,
    renderWidgetPreviewHtml
  };
})();
