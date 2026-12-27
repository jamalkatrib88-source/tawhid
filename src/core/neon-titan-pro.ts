import { appState, $, esc, saveSettingsOnly } from './state';
import { computeIntegrityHash } from './backup-vault';
import { copyText, toast } from './native-bridge';
import { askPrompt } from '../ui/dialogs';
import { scoreArabicHybridMatch } from '../ui/modals';
import {
  getExperienceSettings,
  getNativeDeviceCapabilities,
  getSystemNotificationStatus,
  getVibrationCapabilities,
  isWithinQuietHours,
  updateExperienceConfig,
  updateNotifCategoryConfig,
  type ExperienceSettings,
  type NotifCategoryId
} from './experience-engine';

let tiltBound = false;

/**
 * NEON TITAN v4.0 3D Interactive Micro-Tilt Engine:
 * Applies GPU-composited subtle perspective tilt on .bento-tile & .nt-widget-card
 * strictly when depth3d >= 2 and reducedMotion is OFF. Zero layout thrash.
 */
export function initNeonTitan3DTilt(): void {
  if (tiltBound || typeof document === 'undefined') return;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function' && !window.matchMedia('(pointer: fine)').matches) {
    tiltBound = true;
    return;
  }
  tiltBound = true;

  let activeEl: HTMLElement | null = null;
  let rafId = 0;

  const resetEl = (el: HTMLElement | null) => {
    if (!el) return;
    el.style.transform = '';
    el.style.removeProperty('--nt-glow-x');
    el.style.removeProperty('--nt-glow-y');
  };

  document.addEventListener('pointermove', (ev) => {
    const cfg = getExperienceSettings();
    if (cfg.reducedMotion || cfg.depth3d < 2) {
      if (activeEl) { resetEl(activeEl); activeEl = null; }
      return;
    }
    const target = (ev.target as HTMLElement | null)?.closest<HTMLElement>('.bento-tile, .nt-widget-card') || null;
    if (target !== activeEl) {
      resetEl(activeEl);
      activeEl = target;
    }
    if (!activeEl) return;
    const el = activeEl;
    const cx = ev.clientX;
    const cy = ev.clientY;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      if (r.width < 20 || r.height < 20) return;
      const nx = Math.max(-1, Math.min(1, ((cx - r.left) / r.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((cy - r.top) / r.height) * 2 - 1));
      const maxDeg = cfg.depth3d >= 3 ? 5.5 : 3.2;
      const rx = (-ny * maxDeg).toFixed(2);
      const ry = (nx * maxDeg).toFixed(2);
      el.style.transform = 'perspective(760px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateY(-1px)';
    });
  }, { passive: true });

  const clearAny = () => {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (activeEl) { resetEl(activeEl); activeEl = null; }
  };
  document.addEventListener('pointerup', clearAny, { passive: true });
  document.addEventListener('pointercancel', clearAny, { passive: true });
  window.addEventListener('blur', clearAny);
}

/**
 * Renders Per-Category Notification Channel Controls (Enable / Sound / Vibrate per category).
 */
export function renderPerCategoryNotifMatrix(onUpdated?: () => void): void {
  const host = $('exp-notif-cats-host');
  if (!host) return;
  const cfg = getExperienceSettings();
  const rows: Array<{ id: NotifCategoryId; label: string }> = [
    { id: 'exam_results', label: '📊 نتائج الاختبارات' },
    { id: 'reminders', label: '⏰ التذكيرات المجدولة' },
    { id: 'system_alerts', label: '🔔 تنبيهات المنظومة' },
    { id: 'sync_status', label: '☁️ حالة المزامنة' }
  ];
  host.innerHTML = '';
  rows.forEach((row) => {
    const st = cfg.notifCats[row.id] || { enabled: true, sound: true, vibrate: true };
    const card = document.createElement('div');
    card.className = 'nt-notif-cat-row';

    const title = document.createElement('div');
    title.className = 'nt-notif-cat-lbl';
    title.textContent = row.label;

    const ctrls = document.createElement('div');
    ctrls.className = 'nt-notif-cat-ctrls';

    const mkToggle = (key: 'enabled' | 'sound' | 'vibrate', txt: string, checked: boolean) => {
      const lbl = document.createElement('label');
      lbl.className = 'nt-mini-chk';
      const inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.id = 'exp-nc-' + row.id + '-' + key;
      inp.checked = checked;
      inp.onchange = () => {
        void updateNotifCategoryConfig(row.id, { [key]: inp.checked }).then(() => onUpdated?.());
      };
      const sp = document.createElement('span');
      sp.textContent = txt;
      lbl.append(inp, sp);
      return lbl;
    };

    ctrls.append(
      mkToggle('enabled', 'تفعيل', st.enabled),
      mkToggle('sound', 'صوت', st.sound),
      mkToggle('vibrate', 'اهتزاز', st.vibrate)
    );
    card.append(title, ctrls);
    host.appendChild(card);
  });
}

/**
 * Renders honest real-time Native Android / Device Hardware Capabilities & Diagnostics inside NEON TITAN Center.
 */
export function renderHardwareDiagnosticsPanel(): void {
  const host = $('exp-hw-diag');
  if (!host) return;
  const nativeCap = getNativeDeviceCapabilities();
  const vibCap = getVibrationCapabilities();
  const notifSt = getSystemNotificationStatus();
  const quietNow = isWithinQuietHours();

  const items: Array<[string, string]> = [
    ['بيئة التشغيل', nativeCap.isNativeAndroid ? ('Android أصلي (API ' + nativeCap.sdkInt + ')') : 'متصفح ويب / PWA'],
    ['أيقونة Launcher النشطة', nativeCap.isNativeAndroid ? (nativeCap.activeAlias + ' (20 Alias مدمجة)') : 'معاينة داخلية (تتفعّل في APK)'],
    ['الودجات واختصارات النظام', nativeCap.isNativeAndroid ? '6 ودجات أصلية + 3 اختصارات ضغط مطوّل' : '4 ودجات داخلية (6 ودجات أصلية في APK)'],
    ['وضع رنين النظام (Audio)', nativeCap.isNativeAndroid ? (nativeCap.ringerMode === 'silent' ? 'صامت (محترم)' : (nativeCap.ringerMode === 'vibrate' ? 'اهتزاز فقط' : 'عادي • AudioFocus نشط')) : 'Web Audio API محلي'],
    ['محرك الاهتزاز', vibCap.supportsAmplitude ? 'VibratorManager + تحكم بالشدة ✓' : (vibCap.hasNavigatorVibrate ? 'اهتزاز قياسي بدون تحكم شدة' : 'غير متاح في المتصفح')],
    ['حالة الإشعارات والهدوء', notifSt.labelAr + (quietNow ? ' • 🌙 ساعات الهدوء نشطة الآن' : '')]
  ];

  host.innerHTML = items.map(([k, v]) =>
    '<div class="snap-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px;margin-bottom:4px;">' +
    '<span class="muted" style="font-size:0.72rem;font-weight:800;">' + esc(k) + '</span>' +
    '<strong style="font-size:0.73rem;text-align:left;">' + esc(v) + '</strong></div>'
  ).join('');
}

interface PortableSettingsBundle {
  schema: 'tawhid-portable-settings-v1';
  checksum: string;
  exportedAt: string;
  ui: {
    theme: string;
    fontSize: 'sm' | 'md' | 'lg' | 'comfort';
    uiMode: 'simple' | 'expert';
    schoolName: string;
    signature: string;
    dualHijriDate: boolean;
    showQrVerifyOnCert: boolean;
    defaultPassMark: number;
    defaultCertL1: string;
    defaultCertL2: string;
    defaultCertL3: string;
    customLevels?: typeof appState.settings.customLevels;
  };
  experience: Partial<ExperienceSettings>;
}

/**
 * Zero-Secret Portable Settings Sync (Phone <-> Tablet):
 * Exports ONLY visual/UX/experience preferences. Strictly EXCLUDES geminiKey, adminKey, appPinHash, scriptUrl!
 */
export async function exportPortableSettingsCode(): Promise<string> {
  const exp = getExperienceSettings();
  const safeExp: Partial<ExperienceSettings> = {
    audioEnabled: exp.audioEnabled,
    audioVolume: exp.audioVolume,
    audioPack: exp.audioPack,
    audioCats: exp.audioCats,
    notifEnabled: exp.notifEnabled,
    notifBannerEnabled: exp.notifBannerEnabled,
    quietHoursEnabled: exp.quietHoursEnabled,
    quietStartHour: exp.quietStartHour,
    quietEndHour: exp.quietEndHour,
    notifCats: exp.notifCats,
    vibEnabled: exp.vibEnabled,
    vibInteractions: exp.vibInteractions,
    vibNotifications: exp.vibNotifications,
    vibPattern: exp.vibPattern,
    vibCustomPattern: exp.vibCustomPattern,
    vibIntensity: exp.vibIntensity,
    widgetsEnabled: exp.widgetsEnabled,
    widgetStyle: exp.widgetStyle,
    widgetRadiusPx: exp.widgetRadiusPx,
    widgetOrder: exp.widgetOrder,
    widgetVisible: exp.widgetVisible,
    activeLauncherIconId: exp.activeLauncherIconId,
    customColorsEnabled: exp.customColorsEnabled,
    colPrimary: exp.colPrimary,
    colAccent: exp.colAccent,
    colBg: exp.colBg,
    colSurface: exp.colSurface,
    radiusPx: exp.radiusPx,
    depth3d: exp.depth3d,
    surfaceStyle: exp.surfaceStyle,
    motionStyle: exp.motionStyle,
    motionSpeed: exp.motionSpeed,
    reducedMotion: exp.reducedMotion
  };
  const uiPayload: PortableSettingsBundle['ui'] = {
    theme: appState.settings.theme || 'midnight-gold',
    fontSize: appState.settings.fontSize || 'md',
    uiMode: appState.settings.uiMode === 'expert' ? 'expert' : 'simple',
    schoolName: appState.settings.schoolName || 'مدرسة التوحيد',
    signature: appState.settings.signature || 'المعلم المشرف',
    dualHijriDate: Boolean(appState.settings.dualHijriDate),
    showQrVerifyOnCert: Boolean(appState.settings.showQrVerifyOnCert),
    defaultPassMark: Number(appState.settings.defaultPassMark) || 60,
    defaultCertL1: String(appState.settings.defaultCertL1 || 'growth_sprout'),
    defaultCertL2: String(appState.settings.defaultCertL2 || 'royal_marble_gold'),
    defaultCertL3: String(appState.settings.defaultCertL3 || 'andalus_emerald_gold'),
    customLevels: appState.settings.customLevels
  };
  const checksum = computeIntegrityHash(JSON.stringify({ ui: uiPayload, experience: safeExp }));
  const bundle: PortableSettingsBundle = {
    schema: 'tawhid-portable-settings-v1',
    checksum,
    exportedAt: new Date().toISOString(),
    ui: uiPayload,
    experience: safeExp
  };
  const bytes = new TextEncoder().encode(JSON.stringify(bundle));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const code = 'TWSET1:' + btoa(bin);
  await copyText(code, '✅ تم نسخ رمز نقل الإعدادات الآمن (TWSET1 — خالٍ 100% من المفاتيح السرية)!');
  return code;
}

export async function importPortableSettingsCode(onApplied?: () => void): Promise<boolean> {
  const raw = await askPrompt({
    title: '📲 استيراد إعدادات من جهاز آخر (TWSET1)',
    message: 'الصق رمز نقل الإعدادات (لا يمسّ مفاتيح API ولا بيانات طلابك):',
    placeholder: 'TWSET1:...',
    okText: 'تطبيق الإعدادات'
  });
  if (!raw || !raw.trim()) return false;
  const clean = raw.trim();
  if (!clean.startsWith('TWSET1:')) {
    toast('❌ صيغة الرمز غير صالحة — يجب أن يبدأ بـ TWSET1:', 'err');
    return false;
  }
  try {
    const bin = atob(clean.slice(7));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as PortableSettingsBundle;
    if (parsed.schema !== 'tawhid-portable-settings-v1' || !parsed.ui) {
      throw new Error('صيغة إعدادات غير مدعومة.');
    }
    const expected = computeIntegrityHash(JSON.stringify({ ui: parsed.ui, experience: parsed.experience }));
    if (parsed.checksum && parsed.checksum !== expected) {
      throw new Error('فشل التحقق من سلامة الرمز (Checksum mismatch).');
    }
    appState.settings.theme = parsed.ui.theme || appState.settings.theme;
    if (parsed.ui.fontSize) appState.settings.fontSize = parsed.ui.fontSize;
    if (parsed.ui.uiMode) appState.settings.uiMode = parsed.ui.uiMode;
    if (parsed.ui.schoolName) appState.settings.schoolName = parsed.ui.schoolName;
    if (parsed.ui.signature) appState.settings.signature = parsed.ui.signature;
    appState.settings.dualHijriDate = Boolean(parsed.ui.dualHijriDate);
    appState.settings.showQrVerifyOnCert = Boolean(parsed.ui.showQrVerifyOnCert);
    if (parsed.ui.defaultPassMark) appState.settings.defaultPassMark = parsed.ui.defaultPassMark;
    if (parsed.ui.customLevels) appState.settings.customLevels = parsed.ui.customLevels;
    saveSettingsOnly();
    if (parsed.experience && typeof parsed.experience === 'object') {
      await updateExperienceConfig(parsed.experience);
    }
    onApplied?.();
    toast('✅ تم تطبيق إعدادات المظهر والتجربة بنجاح دون مساس بالبيانات أو المفاتيح!', 'ok');
    return true;
  } catch (err) {
    toast('❌ تعذّر استيراد الرمز: ' + (err as Error).message, 'err');
    return false;
  }
}

/**
 * Repeatable Deterministic Arabic Search Precision Self-Benchmark (Phase 9 of Search Protocol).
 */
export function runLocalSearchBenchmark(): { passed: number; total: number; precisionPct: number; labelAr: string } {
  const cases: Array<{ q: string; good: string; bad: string }> = [
    { q: 'أحمد خالد', good: 'احمد خالد قطريب', bad: 'سارة محمود' },
    { q: 'أحكام التجويد', good: 'اختبار أحكام التجويد والمدود', bad: 'جدول الضرب' },
    { q: 'فاطمة', good: 'فاطمه سعيد علي', bad: 'إبراهيم عمر' },
    { q: 'العقيدة', good: 'مسابقة معالم العَقِيدَة والتوحيد', bad: 'قواعد الإملاء' },
    { q: 'سادس', good: 'الصف السادس — شعبة أ', bad: 'الأول الابتدائي' }
  ];
  let passed = 0;
  cases.forEach((c) => {
    const sGood = scoreArabicHybridMatch(c.q, c.good);
    const sBad = scoreArabicHybridMatch(c.q, c.bad);
    if (sGood >= 50 && sBad === 0) passed++;
  });
  const total = cases.length;
  const precisionPct = Math.round((passed / total) * 100);
  return {
    passed,
    total,
    precisionPct,
    labelAr: passed + '/' + total + ' (' + precisionPct + '% دقة مطابقة عربية)'
  };
}
