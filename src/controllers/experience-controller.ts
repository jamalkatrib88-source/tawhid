import { $, esc } from '../core/state';
import { makeBtn } from '../core/architecture';
import { toast } from '../core/native-bridge';
import { askConfirmAsync, askPrompt } from '../ui/dialogs';
import {
  applyCustomThemePreset, cancelQuickReminder, clearCustomAlertAudio, clearNotificationInbox,
  computeHexContrast, deleteCustomThemePreset, dispatchSmartNotification, duplicateCustomThemePreset,
  exportExperienceSettingsJson, getExperienceSettings, getSystemNotificationStatus,
  getVibrationCapabilities, importCustomAlertAudioFile, importCustomAppIconFile,
  importExperienceSettingsJson, LAUNCHER_ICON_GALLERY,
  listActiveReminders, listCustomThemePresets, listNotificationInbox, moveWidgetOrder,
  openNativeNotificationSettings, playAppSound, renameCustomThemePreset, renderHomeLiveWidgets,
  requestSystemNotificationPermission, resetExperienceDefaults, saveCustomThemePreset,
  scheduleQuickReminder, selectAppLauncherIcon, triggerHapticPattern, updateExperienceConfig,
  type MotionSpeedId, type MotionStyleId, type SoundTonePackId, type VibrationPatternId,
  type WidgetSlotId, type WidgetStyleId
} from '../core/experience-engine';

export interface ExperienceControllerDeps {
  goTab: (tabId: string) => void;
  closeModal: (id: string) => void;
}

let expDeps: ExperienceControllerDeps = {
  goTab: () => {},
  closeModal: () => {}
};

export function bindExperienceControllerDeps(deps: ExperienceControllerDeps): void {
  expDeps = deps;
}

export function renderExperienceCenterUI(): void {
  const cfg = getExperienceSettings();
  const setC = (id: string, v: boolean) => { const el = $<HTMLInputElement>(id); if (el) el.checked = v; };
  const setV = (id: string, v: string) => { const el = $<HTMLInputElement | HTMLSelectElement>(id); if (el && document.activeElement !== el) el.value = v; };

  setC('exp-aud-en', cfg.audioEnabled);
  setV('exp-aud-pack', cfg.audioPack);
  setV('exp-aud-vol', String(cfg.audioVolume));
  const vl = $('exp-aud-vol-lbl'); if (vl) vl.textContent = Math.round(cfg.audioVolume * 100) + '%';
  setC('exp-ac-nav', cfg.audioCats.nav);
  setC('exp-ac-click', cfg.audioCats.click);
  setC('exp-ac-success', cfg.audioCats.success);
  setC('exp-ac-warn', cfg.audioCats.warn);
  setC('exp-ac-error', cfg.audioCats.error);
  setC('exp-ac-notif', cfg.audioCats.notif);
  const caLbl = $('exp-custom-audio-lbl');
  if (caLbl) caLbl.textContent = cfg.customAudioName ? ('🎵 المخصّصة: ' + cfg.customAudioName) : 'الافتراضي: المولّد الصوتي المحلي';

  setC('exp-ntf-en', cfg.notifEnabled);
  setC('exp-ntf-ban', cfg.notifBannerEnabled);
  const ns = $('exp-ntf-status'); if (ns) ns.textContent = getSystemNotificationStatus().labelAr;
  const ic = $('exp-inbox-cnt'); if (ic) ic.textContent = String(listNotificationInbox().length);

  setC('exp-vib-en', cfg.vibEnabled);
  setC('exp-vib-int', cfg.vibInteractions);
  setC('exp-vib-ntf', cfg.vibNotifications);
  setV('exp-vib-pat', cfg.vibPattern);
  setV('exp-vib-custom', cfg.vibCustomPattern);
  setV('exp-vib-amp', String(cfg.vibIntensity || 180));
  const ampLbl = $('exp-vib-amp-lbl'); if (ampLbl) ampLbl.textContent = Math.round(((cfg.vibIntensity || 180) / 255) * 100) + '%';
  const vibCaps = getVibrationCapabilities();
  const vc = $('exp-vib-cap'); if (vc) vc.textContent = vibCaps.summaryAr;
  const ampWrap = $('exp-vib-amp-wrap');
  if (ampWrap) ampWrap.style.opacity = vibCaps.supportsAmplitude ? '1' : '0.65';

  setC('exp-wid-en', cfg.widgetsEnabled);
  setV('exp-wid-style', cfg.widgetStyle);
  setV('exp-wid-rad', String(cfg.widgetRadiusPx));

  setV('exp-depth-3d', String(cfg.depth3d));
  setV('exp-rad-px', String(cfg.radiusPx));
  setV('exp-mot-style', cfg.motionStyle);
  setV('exp-mot-speed', cfg.motionSpeed);
  setC('exp-red-mot', cfg.reducedMotion);
  setC('exp-col-en', cfg.customColorsEnabled);
  setV('exp-col-pri', cfg.colPrimary);
  setV('exp-col-acc', cfg.colAccent);
  setV('exp-col-bg', cfg.colBg);
  setV('exp-col-surf', cfg.colSurface);

  // Contrast check warning for custom colors
  const cw = $('exp-contrast-warn');
  if (cw) {
    if (cfg.customColorsEnabled) {
      const ratio = computeHexContrast(cfg.colPrimary, cfg.colSurface);
      if (ratio < 4.5) {
        cw.textContent = '⚠️ تنبيه تباين (' + ratio + ':1) — اللون الرئيسي قريب من لون البطاقات، يُنصح بتباين >= 4.5:1.';
        cw.classList.remove('hidden');
      } else {
        cw.classList.add('hidden');
      }
    } else {
      cw.classList.add('hidden');
    }
  }

  // Render Widget Order & Visibility Controls
  const wo = $('exp-wid-order');
  if (wo) {
    const names: Record<WidgetSlotId, string> = {
      pulse_kpi: '📊 الإحصاء السريع',
      quick_actions: '⚡ الوصول الفوري',
      top_students: '🏆 متصدّر الصف',
      reminders_card: '🔔 التذكيرات'
    };
    wo.innerHTML = '';
    cfg.widgetOrder.forEach((slot) => {
      const row = document.createElement('div');
      row.className = 'snap-card';
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 10px;margin-bottom:5px;';
      const lbl = document.createElement('label');
      lbl.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:0.76rem;font-weight:800;';
      const chk = document.createElement('input');
      chk.type = 'checkbox'; chk.checked = Boolean(cfg.widgetVisible[slot]);
      chk.onchange = () => void updateExperienceConfig({ widgetVisible: { ...cfg.widgetVisible, [slot]: chk.checked } }).then(() => renderExperienceCenterUI());
      lbl.append(chk, document.createTextNode(names[slot]));
      const grp = document.createElement('div');
      grp.style.cssText = 'display:flex;gap:4px;';
      grp.append(
        makeBtn('↑', 'btn-outline btn-xs', () => void moveWidgetOrder(slot, -1).then(() => renderExperienceCenterUI())),
        makeBtn('↓', 'btn-outline btn-xs', () => void moveWidgetOrder(slot, 1).then(() => renderExperienceCenterUI()))
      );
      row.append(lbl, grp);
      wo.appendChild(row);
    });
  }

  // Render 20 Launcher Icons Gallery (memoized once — zero <img> thrashing on slider drags!)
  const ig = $('exp-icon-gallery');
  if (ig) {
    if (ig.dataset.built !== '1') {
      ig.innerHTML = '';
      const frag = document.createDocumentFragment();
      LAUNCHER_ICON_GALLERY.forEach((ic) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.iconId = ic.id;
        b.className = 'icon-gal-btn';
        b.innerHTML = '<img src="' + ic.path + '" alt="' + esc(ic.name) + '" loading="lazy"/><span>' + esc(ic.name) + '</span>';
        b.onclick = () => void selectAppIconUI(ic.id);
        frag.appendChild(b);
      });
      ig.appendChild(frag);
      ig.dataset.built = '1';
    }
    ig.querySelectorAll<HTMLButtonElement>('.icon-gal-btn').forEach((b) => {
      b.classList.toggle('active', !cfg.customIconDataUrl && cfg.activeLauncherIconId === b.dataset.iconId);
    });
  }

  // Render Active Reminders
  const rl = $('exp-rem-list');
  if (rl) {
    const list = listActiveReminders();
    rl.innerHTML = '';
    list.forEach((rem) => {
      const row = document.createElement('div');
      row.className = 'snap-card';
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 10px;margin-bottom:4px;font-size:0.74rem;';
      row.innerHTML = '<span>⏰ ' + esc(rem.title) + '</span>';
      row.appendChild(makeBtn('إلغاء', 'btn-danger btn-xs', () => void cancelQuickReminder(rem.id).then(() => { renderExperienceCenterUI(); renderHomeLiveWidgets(); })));
      rl.appendChild(row);
    });
  }

  // Render Saved Custom Theme Presets CRUD
  const pl = $('exp-presets-list');
  if (pl) {
    const presets = listCustomThemePresets();
    pl.innerHTML = '';
    presets.forEach((pr) => {
      const row = document.createElement('div');
      row.className = 'snap-card';
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;padding:7px 10px;margin-bottom:5px;';
      row.innerHTML = '<strong style="font-size:0.76rem;">🎨 ' + esc(pr.name) + '</strong>';
      const br = document.createElement('div'); br.className = 'btn-row';
      br.append(
        makeBtn('تطبيق', 'btn-primary btn-xs', () => void applyCustomThemePreset(pr.id).then(() => { renderExperienceCenterUI(); toast('✅ تم تطبيق السمة: ' + pr.name, 'ok'); })),
        makeBtn('⧉', 'btn-outline btn-xs', () => void duplicateCustomThemePreset(pr.id).then(() => renderExperienceCenterUI())),
        makeBtn('✏️', 'btn-outline btn-xs', async () => {
          const nn = await askPrompt({ title: 'إعادة تسمية السمة', message: 'أدخل الاسم الجديد:', defaultValue: pr.name, okText: 'حفظ' });
          if (nn && nn.trim()) { await renameCustomThemePreset(pr.id, nn); renderExperienceCenterUI(); }
        }),
        makeBtn('🗑️', 'btn-danger btn-xs', async () => {
          const ok = await askConfirmAsync('حذف السمة المخصّصة', 'هل تريد حذف «' + pr.name + '»؟', 'حذف');
          if (ok) { await deleteCustomThemePreset(pr.id); renderExperienceCenterUI(); }
        })
      );
      row.appendChild(br);
      pl.appendChild(row);
    });
  }
}

export function onExpControlChange(): void {
  const gc = (id: string) => Boolean($<HTMLInputElement>(id)?.checked);
  const gv = (id: string) => $<HTMLInputElement | HTMLSelectElement>(id)?.value || '';
  const cur = getExperienceSettings();
  void updateExperienceConfig({
    audioEnabled: gc('exp-aud-en'),
    audioPack: (gv('exp-aud-pack') || cur.audioPack) as SoundTonePackId,
    audioVolume: Math.max(0.05, Math.min(1, Number(gv('exp-aud-vol')) || 0.45)),
    audioCats: {
      ...cur.audioCats,
      nav: gc('exp-ac-nav'),
      click: gc('exp-ac-click'),
      success: gc('exp-ac-success'),
      warn: gc('exp-ac-warn'),
      error: gc('exp-ac-error'),
      notif: gc('exp-ac-notif')
    },
    notifEnabled: gc('exp-ntf-en'),
    notifBannerEnabled: gc('exp-ntf-ban'),
    vibEnabled: gc('exp-vib-en'),
    vibInteractions: gc('exp-vib-int'),
    vibNotifications: gc('exp-vib-ntf'),
    vibPattern: (gv('exp-vib-pat') || cur.vibPattern) as VibrationPatternId,
    vibCustomPattern: gv('exp-vib-custom') || '35,55,35',
    vibIntensity: Math.max(40, Math.min(255, Number(gv('exp-vib-amp')) || 180)),
    widgetsEnabled: gc('exp-wid-en'),
    widgetStyle: (gv('exp-wid-style') || cur.widgetStyle) as WidgetStyleId,
    widgetRadiusPx: Math.max(8, Math.min(28, Number(gv('exp-wid-rad')) || 18)),
    depth3d: Math.max(0, Math.min(3, Number(gv('exp-depth-3d')) || 0)) as 0 | 1 | 2 | 3,
    radiusPx: Math.max(8, Math.min(26, Number(gv('exp-rad-px')) || 16)),
    motionStyle: (gv('exp-mot-style') || 'slide') as MotionStyleId,
    motionSpeed: (gv('exp-mot-speed') || 'normal') as MotionSpeedId,
    reducedMotion: gc('exp-red-mot'),
    customColorsEnabled: gc('exp-col-en'),
    colPrimary: gv('exp-col-pri') || cur.colPrimary,
    colAccent: gv('exp-col-acc') || cur.colAccent,
    colBg: gv('exp-col-bg') || cur.colBg,
    colSurface: gv('exp-col-surf') || cur.colSurface
  }).then(() => renderExperienceCenterUI());
}

export function testExperienceSound(): void {
  const ok = playAppSound('success', true);
  toast(ok ? '🔊 تم تشغيل نغمة الاختبار بنجاح!' : '⚠️ المتصفح يمنع الصوت قبل التفاعل أو الجهاز صامت.', ok ? 'ok' : 'warn');
}

export function testExperienceVibration(): void {
  const ok = triggerHapticPattern(undefined, 'interactions', true);
  toast(ok ? '📳 تم تشغيل نمط الاهتزاز المحدد!' : 'ℹ️ محرك الاهتزاز غير متاح في هذا المتصفح (يعمل على هاتف Android).', ok ? 'ok' : 'info');
}

export function previewExperienceNotification(): void {
  dispatchSmartNotification({
    category: 'system_alerts',
    title: '✨ معاينة الإشعار الذكي — NEON TITAN v4.0',
    body: 'اضغط على الإشعار للانتقال مباشرةً إلى صفحة النتائج.',
    targetTab: 'results',
    forcePreview: true
  });
  renderExperienceCenterUI();
}

export function openOsNotifSettingsUI(): void {
  const ok = openNativeNotificationSettings();
  if (!ok) toast('ℹ️ إعدادات القنوات الأصلية متاحة داخل تطبيق Android APK على الهاتف.', 'info');
}

export async function requestNotifPermissionUI(): Promise<void> {
  const res = await requestSystemNotificationPermission();
  renderExperienceCenterUI();
  toast(res === 'granted' ? '✅ تم منح إذن الإشعارات بنجاح!' : 'ℹ️ حالة إذن النظام: ' + res, res === 'granted' ? 'ok' : 'info');
}

export function openNotifInboxModal(): void {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  const list = listNotificationInbox();
  t.textContent = '📥 صندوق الإشعارات (' + list.length + ')';
  b.innerHTML = '';
  if (list.length) {
    const clrRow = document.createElement('div'); clrRow.className = 'btn-row'; clrRow.style.marginBottom = '8px';
    clrRow.appendChild(makeBtn('مسح الصندوق', 'btn-danger btn-xs', () => void clearNotificationInbox().then(() => { renderExperienceCenterUI(); openNotifInboxModal(); })));
    b.appendChild(clrRow);
  }
  if (!list.length) {
    b.appendChild(Object.assign(document.createElement('div'), { className: 'empty', textContent: 'صندوق الإشعارات فارغ حالياً.' }));
  } else {
    list.forEach((it) => {
      const card = document.createElement('div'); card.className = 'snap-card'; card.style.cursor = 'pointer';
      card.innerHTML =
        '<div style="display:flex;justify-content:space-between;gap:6px;"><strong>' + esc(it.title) + '</strong><span class="muted" style="font-size:0.7rem;">' + new Date(it.ts).toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' }) + '</span></div>' +
        '<div class="muted" style="font-size:0.74rem;margin-top:3px;">' + esc(it.body) + '</div>';
      card.onclick = () => { expDeps.closeModal('modal-sheet'); expDeps.goTab(it.targetTab); };
      b.appendChild(card);
    });
  }
  $('modal-sheet')?.classList.remove('hidden');
}

export async function scheduleAppReminder(): Promise<void> {
  const title = ($<HTMLInputElement>('exp-rem-title')?.value || '').trim() || 'مراجعة اختبارات اليوم';
  const mins = Number($<HTMLSelectElement>('exp-rem-mins')?.value || 15);
  await scheduleQuickReminder(title, mins, 'exams');
  const inp = $<HTMLInputElement>('exp-rem-title'); if (inp) inp.value = '';
  renderExperienceCenterUI();
  renderHomeLiveWidgets();
  toast('✅ تم جدولة التذكير بعد ' + mins + ' دقيقة!', 'ok');
}

export async function onUploadCustomAudio(input: HTMLInputElement): Promise<void> {
  const f = input.files?.[0]; input.value = ''; if (!f) return;
  try {
    const nm = await importCustomAlertAudioFile(f);
    renderExperienceCenterUI();
    toast('✅ تم حفظ النغمة المخصّصة: ' + nm, 'ok');
  } catch (err) {
    toast('❌ ' + (err as Error).message, 'err');
  }
}

export async function clearCustomAudio(): Promise<void> {
  await clearCustomAlertAudio();
  renderExperienceCenterUI();
  toast('تمت استعادة المولّد الصوتي الافتراضي.', 'info');
}

export async function selectAppIconUI(iconId: string): Promise<void> {
  const res = await selectAppLauncherIcon(iconId);
  renderExperienceCenterUI();
  toast(res.nativeSwitched
    ? '✅ تم تبديل الأيقونة داخل التطبيق وفي Launcher إلى: ' + res.label
    : '✅ تم اعتماد الأيقونة «' + res.label + '» داخل التطبيق (والأيقونة الذهبية 3D مدمجة في الـ APK الخارجي).', 'ok');
}

export async function onUploadCustomAppIcon(input: HTMLInputElement): Promise<void> {
  const f = input.files?.[0]; input.value = ''; if (!f) return;
  try {
    await importCustomAppIconFile(f);
    renderExperienceCenterUI();
    toast('✅ تم استيراد وتفعيل أيقونتك الخاصة بنجاح!', 'ok');
  } catch (err) {
    toast('❌ ' + (err as Error).message, 'err');
  }
}

export async function saveCustomThemeUI(): Promise<void> {
  const nm = await askPrompt({ title: 'حفظ السمة المخصّصة', message: 'أدخل اسماً للسمة الجديدة:', defaultValue: 'سمتي الذهبية 3D', okText: 'حفظ السمة' });
  if (!nm || !nm.trim()) return;
  await saveCustomThemePreset(nm);
  renderExperienceCenterUI();
  toast('✅ تم حفظ السمة المخصّصة في IndexedDB!', 'ok');
}

export function exportExperienceJsonUI(): void {
  exportExperienceSettingsJson();
}

export async function importExperienceJsonUI(input: HTMLInputElement): Promise<void> {
  const f = input.files?.[0]; input.value = ''; if (!f) return;
  try {
    await importExperienceSettingsJson(await f.text());
    renderExperienceCenterUI();
    toast('✅ تم استيراد إعدادات التجربة والسمات بنجاح!', 'ok');
  } catch (err) {
    toast('❌ ' + (err as Error).message, 'err');
  }
}

export async function resetExperienceUI(): Promise<void> {
  const ok = await askConfirmAsync('استعادة افتراضيات الصوت والتجربة 3D', 'هل تريد إعادة الصوت والإشعارات والاهتزاز والودجات والألوان 3D للإعدادات الافتراضية؟', 'استعادة');
  if (!ok) return;
  await resetExperienceDefaults();
  renderExperienceCenterUI();
  toast('✅ تمت استعادة إعدادات التجربة الافتراضية.', 'ok');
}
