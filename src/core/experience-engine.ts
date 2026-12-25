import { idbDelete, idbGet, idbPut } from './idb';
import { appState, DEFAULT_EXPERIENCE_SETTINGS, esc, getExperienceSettings, saveSettingsOnly, $ } from './state';
import { getOfflineStatusSnapshot } from './offline-manager';
import { toast } from './native-bridge';
import type {
  CustomThemePreset,
  Depth3dLevel,
  ExperienceSettings,
  MotionSpeedId,
  MotionStyleId,
  NotificationCategory,
  SoundEventKind,
  SoundTonePack,
  SurfaceStyleId,
  VibrationPatternId,
  WidgetCardId,
  WidgetStyleMode
} from './types';

// ==================== 1. ADVANCED WEB AUDIO ENGINE (100% OFFLINE + CUSTOM DEVICE AUDIO) ====================
const CUSTOM_AUDIO_IDB_KEY = 'tawhid_custom_alert_audio_v1';
const NOTIF_INBOX_IDB_KEY = 'tawhid_notif_inbox_v1';

let sharedAudioCtx: AudioContext | null = null;
let lastSoundPlayedMs = 0;
let cachedCustomAudioDataUrl: string | null = null;
let activeCustomAudioEl: HTMLAudioElement | null = null;

export const SOUND_TONE_PACKS: Array<{ id: SoundTonePack; name: string; wave: OscillatorType; freqs: Record<SoundEventKind, number[]> }> = [
  { id: 'crystal',    name: 'كريستال نقي',      wave: 'sine',     freqs: { click: [720],      success: [523, 659, 784], alert: [660, 880], error: [280, 210], nav: [540, 620] } },
  { id: 'marimba',    name: 'ماريمبا دافئ',     wave: 'triangle', freqs: { click: [560],      success: [440, 554, 659], alert: [587, 740], error: [240, 180], nav: [480, 560] } },
  { id: 'classic',    name: 'كلاسيكي هادئ',     wave: 'sine',     freqs: { click: [640],      success: [587, 880],      alert: [700, 700], error: [260, 195], nav: [500] } },
  { id: 'soft_chime', name: 'رنين ناعم',        wave: 'sine',     freqs: { click: [820],      success: [659, 784, 988], alert: [784, 659], error: [300, 220], nav: [620, 700] } },
  { id: 'digital',    name: 'رقمي حديث',        wave: 'square',   freqs: { click: [900],      success: [600, 900],      alert: [820, 1040],error: [220, 160], nav: [680] } },
  { id: 'oud_warm',   name: 'وتر شرقي دافئ',    wave: 'triangle', freqs: { click: [420],      success: [392, 494, 587], alert: [494, 587], error: [220, 174], nav: [392, 440] } }
];

function getAudioCtx(): AudioContext | null {
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!sharedAudioCtx) sharedAudioCtx = new Ctor();
    if (sharedAudioCtx.state === 'suspended') void sharedAudioCtx.resume().catch(() => {});
    return sharedAudioCtx;
  } catch (_) {
    return null;
  }
}

export function suspendAudioEngineForBackground(): void {
  try {
    if (activeCustomAudioEl) {
      activeCustomAudioEl.pause();
      activeCustomAudioEl.currentTime = 0;
    }
    if (sharedAudioCtx && sharedAudioCtx.state === 'running') {
      void sharedAudioCtx.suspend().catch(() => {});
    }
  } catch (_) {}
}

export async function hydrateCustomAlertAudio(): Promise<void> {
  try {
    const rec = await idbGet<{ key: string; dataUrl?: string }>('kv', CUSTOM_AUDIO_IDB_KEY);
    cachedCustomAudioDataUrl = typeof rec?.dataUrl === 'string' ? rec.dataUrl : null;
  } catch (_) {
    cachedCustomAudioDataUrl = null;
  }
}

export async function importCustomAlertAudioFile(file: File): Promise<{ ok: boolean; name: string; error?: string }> {
  if (!file) return { ok: false, name: '', error: 'لم يُختر ملف صوتي.' };
  const okMime = /^audio\/(mpeg|mp3|wav|ogg|webm|mp4|x-m4a|aac)$/i.test(file.type || '');
  if (!okMime) return { ok: false, name: '', error: 'الصيغة غير مدعومة — اختر ملف MP3 أو WAV أو OGG أو M4A.' };
  if (file.size > 1500 * 1024) return { ok: false, name: '', error: 'حجم الملف الصوتي يتجاوز 1.5 ميغابايت — اختر نغمة قصيرة.' };

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || ''));
    fr.onerror = () => reject(new Error('تعذّرت قراءة الملف الصوتي.'));
    fr.readAsDataURL(file);
  });
  await idbPut('kv', { key: CUSTOM_AUDIO_IDB_KEY, dataUrl, name: file.name, updatedAt: Date.now() });
  cachedCustomAudioDataUrl = dataUrl;
  const exp = getExperienceSettings();
  exp.audio.hasCustomAudio = true;
  exp.audio.customAudioName = file.name.slice(0, 40);
  appState.settings.experience = exp;
  saveSettingsOnly();
  return { ok: true, name: exp.audio.customAudioName };
}

export async function clearCustomAlertAudio(): Promise<void> {
  cachedCustomAudioDataUrl = null;
  await idbDelete('kv', CUSTOM_AUDIO_IDB_KEY).catch(() => {});
  const exp = getExperienceSettings();
  exp.audio.hasCustomAudio = false;
  exp.audio.customAudioName = '';
  appState.settings.experience = exp;
  saveSettingsOnly();
}

export function playAppSound(kind: SoundEventKind, forcePreview = false): boolean {
  const exp = getExperienceSettings();
  if (!forcePreview) {
    if (!exp.audio.enabled) return false;
    if (kind === 'click' && !exp.audio.clicks) return false;
    if (kind === 'success' && !exp.audio.success) return false;
    if (kind === 'alert' && !exp.audio.alerts) return false;
    if (kind === 'error' && !exp.audio.errors) return false;
    if (kind === 'nav' && !exp.audio.navigation) return false;
  }

  // Anti-overlap debounce guard (prevents sound flood on rapid taps)
  const now = Date.now();
  if (!forcePreview && now - lastSoundPlayedMs < 75) return false;
  lastSoundPlayedMs = now;

  const vol = Math.max(0.05, Math.min(1, Number(exp.audio.volume) || 0.55));

  // Use custom user audio file for alert/success if loaded
  if ((kind === 'alert' || kind === 'success') && exp.audio.hasCustomAudio && cachedCustomAudioDataUrl) {
    try {
      if (activeCustomAudioEl) {
        activeCustomAudioEl.pause();
        activeCustomAudioEl.currentTime = 0;
      }
      const el = new Audio(cachedCustomAudioDataUrl);
      el.volume = vol;
      activeCustomAudioEl = el;
      void el.play().catch(() => {});
      return true;
    } catch (_) {}
  }

  const ctx = getAudioCtx();
  if (!ctx) return false;

  try {
    const pack = SOUND_TONE_PACKS.find((p) => p.id === exp.audio.tonePack) || SOUND_TONE_PACKS[0];
    const notes = pack.freqs[kind] || [600];
    const t0 = ctx.currentTime;
    const stepDur = kind === 'click' ? 0.045 : (kind === 'nav' ? 0.06 : 0.11);
    const peakGain = (pack.wave === 'square' ? 0.14 : 0.28) * vol;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = pack.wave;
      osc.frequency.setValueAtTime(freq, t0 + idx * stepDur);
      gain.gain.setValueAtTime(0.0001, t0 + idx * stepDur);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peakGain), t0 + idx * stepDur + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (idx + 1) * stepDur + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0 + idx * stepDur);
      osc.stop(t0 + (idx + 1) * stepDur + 0.05);
    });
    return true;
  } catch (_) {
    return false;
  }
}

// ==================== 2. VIBRATION & HAPTIC ENGINE (CAPACITOR HAPTICS + WEB VIBRATE + 7 PATTERNS) ====================
export const VIBRATION_PATTERNS: Array<{ id: VibrationPatternId; name: string; ms: number[]; capStyle: 'LIGHT' | 'MEDIUM' | 'HEAVY' }> = [
  { id: 'short',  name: 'نبضة قصيرة',    ms: [22],                 capStyle: 'LIGHT' },
  { id: 'double', name: 'نبضة مزدوجة',   ms: [28, 55, 28],         capStyle: 'MEDIUM' },
  { id: 'triple', name: 'نبضة ثلاثية',   ms: [24, 48, 24, 48, 24], capStyle: 'MEDIUM' },
  { id: 'long',   name: 'نبضة طويلة',    ms: [130],                capStyle: 'HEAVY' },
  { id: 'gentle', name: 'لمسة ناعمة',    ms: [14],                 capStyle: 'LIGHT' },
  { id: 'strong', name: 'تنبيه قوي',     ms: [70, 50, 110],        capStyle: 'HEAVY' },
  { id: 'custom', name: 'نمط مخصّص',     ms: [30, 60, 30],         capStyle: 'MEDIUM' }
];

export function parseCustomVibrationPattern(raw: string): number[] {
  const parts = String(raw || '')
    .split(/[,،\s]+/)
    .map((x) => Math.round(Number(x)))
    .filter((n) => Number.isFinite(n) && n >= 10 && n <= 600)
    .slice(0, 8);
  return parts.length ? parts : [30, 60, 30];
}

export function getVibrationCapabilities(): { hasCapacitorHaptics: boolean; hasNavigatorVibrate: boolean; summaryAr: string } {
  const cap = (window as unknown as { Capacitor?: { Plugins?: { Haptics?: { impact?: unknown; vibrate?: unknown } } } }).Capacitor?.Plugins?.Haptics;
  const hasCap = Boolean(cap && (typeof cap.impact === 'function' || typeof cap.vibrate === 'function'));
  const hasNav = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  const summaryAr = hasCap
    ? 'محرك اهتزاز أندرويد الأصلي متاح (@capacitor/haptics ✓)'
    : hasNav
      ? 'اهتزاز المتصفح/WebView متاح (navigator.vibrate ✓)'
      : 'هذا الجهاز أو المتصفح لا يكشف واجهة اهتزاز برمجية';
  return { hasCapacitorHaptics: hasCap, hasNavigatorVibrate: hasNav, summaryAr };
}

export function triggerHapticPattern(
  scope: 'interaction' | 'notification' | 'alert',
  overridePattern?: VibrationPatternId,
  forceTest = false
): boolean {
  const exp = getExperienceSettings();
  if (!forceTest) {
    if (!exp.vibration.enabled) return false;
    if (scope === 'interaction' && !exp.vibration.interactions) return false;
    if (scope === 'notification' && !exp.vibration.notifications) return false;
    if (scope === 'alert' && !exp.vibration.alerts) return false;
  }

  const patId = overridePattern || exp.vibration.pattern || 'short';
  const def = VIBRATION_PATTERNS.find((p) => p.id === patId) || VIBRATION_PATTERNS[0];
  const msArr = patId === 'custom' ? parseCustomVibrationPattern(exp.vibration.customPatternStr) : def.ms;

  let fired = false;
  try {
    const capH = (window as unknown as {
      Capacitor?: { Plugins?: { Haptics?: { impact?: (o: { style: string }) => void; vibrate?: (o: { duration: number }) => void } } };
    }).Capacitor?.Plugins?.Haptics;
    if (capH) {
      if (patId === 'long' && typeof capH.vibrate === 'function') {
        capH.vibrate({ duration: msArr[0] || 130 });
      } else if (typeof capH.impact === 'function') {
        capH.impact({ style: def.capStyle });
      }
      fired = true;
    }
  } catch (_) {}

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(msArr);
      fired = true;
    }
  } catch (_) {}

  return fired;
}

// ==================== 3. SMART NOTIFICATION CENTER (IN-APP BANNER + SYSTEM WEB NOTIFICATION + INBOX) ====================
export interface AppNotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  targetTab: 'home' | 'studio' | 'exams' | 'results' | 'settings';
  createdAtIso: string;
  read: boolean;
  deliveredVia: 'banner' | 'toast' | 'system';
}

export const NOTIFICATION_CATEGORY_META: Array<{ id: NotificationCategory; name: string; desc: string }> = [
  { id: 'exam_results',  name: 'نتائج الاختبارات',     desc: 'وصول نتائج طلاب جدد أو اكتمال التصحيح' },
  { id: 'sync_status',   name: 'حالة المزامنة السحابية',desc: 'اكتمال مزامنة السحابة أو تعذّر الاتصال' },
  { id: 'backup_alerts', name: 'تنبيهات خزنة الأمان',  desc: 'حفظ النسخ التلقائية أو تحذيرات السلامة' },
  { id: 'reminders',     name: 'التذكيرات التعليمية',   desc: 'تذكيرات المراجعة السريعة وتجهيز الاختبارات' }
];

export function getSystemNotificationPermissionStatus(): 'granted' | 'denied' | 'default' | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestSystemNotificationPermission(): Promise<'granted' | 'denied' | 'default' | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch (_) {
    return Notification.permission;
  }
}

export async function listNotificationInbox(): Promise<AppNotificationItem[]> {
  try {
    const rec = await idbGet<{ key: string; list?: AppNotificationItem[] }>('kv', NOTIF_INBOX_IDB_KEY);
    return Array.isArray(rec?.list) ? rec.list : [];
  } catch (_) {
    return [];
  }
}

export async function clearNotificationInbox(): Promise<void> {
  await idbPut('kv', { key: NOTIF_INBOX_IDB_KEY, list: [], updatedAt: Date.now() }).catch(() => {});
}

let notifBannerTimer: ReturnType<typeof setTimeout> | null = null;

export async function dispatchSmartNotification(opts: {
  category: NotificationCategory;
  title: string;
  body: string;
  targetTab?: AppNotificationItem['targetTab'];
  forcePreview?: boolean;
  onNavigate?: (tab: AppNotificationItem['targetTab']) => void;
}): Promise<{ delivered: boolean; mode: 'banner' | 'toast' | 'system' | 'blocked'; reason?: string }> {
  const exp = getExperienceSettings();
  const catCfg = exp.notifications.categories[opts.category];
  if (!opts.forcePreview && (!exp.notifications.enabled || !catCfg?.enabled)) {
    return { delivered: false, mode: 'blocked', reason: 'فئة الإشعارات معطّلة من الإعدادات.' };
  }

  if (catCfg?.sound || opts.forcePreview) playAppSound(opts.category === 'backup_alerts' ? 'alert' : 'success', Boolean(opts.forcePreview));
  if (catCfg?.vibrate || opts.forcePreview) triggerHapticPattern('notification', undefined, Boolean(opts.forcePreview));

  const targetTab = opts.targetTab || 'home';
  let deliveredVia: AppNotificationItem['deliveredVia'] = exp.notifications.displayMode === 'toast' ? 'toast' : 'banner';

  // Try real OS/Browser Notification API if user chose 'system' and permission is granted!
  if (exp.notifications.displayMode === 'system' && getSystemNotificationPermissionStatus() === 'granted') {
    try {
      const n = new Notification(opts.title, {
        body: opts.body,
        icon: './icon-512.png',
        dir: 'rtl',
        lang: 'ar',
        tag: 'tawhid-' + opts.category
      });
      n.onclick = () => {
        window.focus();
        opts.onNavigate?.(targetTab);
      };
      deliveredVia = 'system';
    } catch (_) {
      deliveredVia = 'banner';
    }
  }

  // Always save to Notification Inbox
  const entry: AppNotificationItem = {
    id: 'NTF_' + Date.now().toString(36),
    category: opts.category,
    title: opts.title,
    body: opts.body,
    targetTab,
    createdAtIso: new Date().toISOString(),
    read: false,
    deliveredVia
  };
  const cur = await listNotificationInbox();
  await idbPut('kv', { key: NOTIF_INBOX_IDB_KEY, list: [entry, ...cur].slice(0, 40), updatedAt: Date.now() }).catch(() => {});

  if (deliveredVia === 'toast') {
    toast(opts.title + ' — ' + opts.body, 'info');
  } else {
    const banner = $('smart-notif-banner');
    if (banner) {
      banner.innerHTML =
        '<div class="snb-body"><strong>🔔 ' + esc(opts.title) + '</strong><span>' + esc(opts.body) + '</span></div>' +
        '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">' +
          '<span class="badge b-primary">فتح</span>' +
          '<button id="snb-close-btn" type="button" class="btn btn-outline btn-xs" style="min-height:28px;padding:2px 8px;" aria-label="إغلاق الإشعار">×</button>' +
        '</div>';
      banner.classList.remove('hidden');
      const clsBtn = $('snb-close-btn');
      if (clsBtn) {
        clsBtn.onclick = (ev) => {
          ev.stopPropagation();
          banner.classList.add('hidden');
        };
      }
      banner.onclick = () => {
        banner.classList.add('hidden');
        opts.onNavigate?.(targetTab);
      };
      if (notifBannerTimer) clearTimeout(notifBannerTimer);
      notifBannerTimer = setTimeout(() => banner.classList.add('hidden'), 5200);
    } else {
      toast(opts.title + ' — ' + opts.body, 'info');
    }
  }

  return { delivered: true, mode: deliveredVia };
}

// ==================== 4. LIVE INTERACTIVE DASHBOARD WIDGETS ENGINE ====================
export function renderHomeLiveWidgets(actions: {
  openExams: () => void;
  openResults: () => void;
  openHonorStudio: () => void;
  openCards: () => void;
  syncNow: () => void;
  openBackup: () => void;
}): void {
  const host = $('home-widgets-rack');
  if (!host) return;
  const wCfg = getExperienceSettings().widgets;
  host.classList.toggle('hidden', !wCfg.enabled);
  if (!wCfg.enabled) return;

  host.setAttribute('data-wstyle', wCfg.style || 'medium');
  host.style.setProperty('--w-rad', Math.max(8, Math.min(28, Number(wCfg.radiusPx) || 18)) + 'px');

  const examsCnt = appState.exams.length;
  const resCnt = appState.results.length;
  const avgPct = resCnt ? Math.round(appState.results.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / resCnt) : 0;
  const offSnap = getOfflineStatusSnapshot();

  interface WCard {
    id: WidgetCardId;
    show: boolean;
    icon: string;
    title: string;
    metric: string;
    sub: string;
    tone: string;
    run: () => void;
  }

  const cards: WCard[] = [
    {
      id: 'exams',
      show: wCfg.showExamQuick,
      icon: '📝',
      title: 'ودجت الاختبارات',
      metric: String(examsCnt),
      sub: 'اختبار منشور • اضغط للإنشاء',
      tone: 'w-pri',
      run: actions.openExams
    },
    {
      id: 'results',
      show: wCfg.showResultsPulse,
      icon: '📊',
      title: 'ودجت النتائج والمتوسط',
      metric: resCnt ? avgPct + '%' : '—',
      sub: resCnt + ' نتيجة مسجّلة',
      tone: 'w-ok',
      run: actions.openResults
    },
    {
      id: 'honor',
      show: wCfg.showHonorQuick,
      icon: '🏆',
      title: 'ودجت بطاقات التكريم',
      metric: '100×100',
      sub: '100 قالب نتائج • فتح فوري',
      tone: 'w-gold',
      run: actions.openHonorStudio
    },
    {
      id: 'cards',
      show: wCfg.showCardsQuick,
      icon: '🎨',
      title: 'ودجت البطاقات التعليمية',
      metric: '8K',
      sub: 'استوديو الشرائح 100×100',
      tone: 'w-acc',
      run: actions.openCards
    },
    {
      id: 'sync',
      show: wCfg.showSyncStatus,
      icon: offSnap.online ? '☁️' : '📴',
      title: 'ودجت المزامنة والاتصال',
      metric: offSnap.online ? 'متصل' : 'أوفلاين',
      sub: offSnap.pendingQueueCount ? offSnap.pendingQueueCount + ' عملية معلّقة' : 'آخر مزامنة: ' + offSnap.lastSyncLabel,
      tone: offSnap.online ? 'w-ok' : 'w-warn',
      run: actions.syncNow
    },
    {
      id: 'backup',
      show: wCfg.showBackupStatus,
      icon: '🛡️',
      title: 'ودجت خزنة الأمان',
      metric: 'Checksum',
      sub: 'نسخ محلية موثّقة • استعادة آمنة',
      tone: 'w-pri',
      run: actions.openBackup
    }
  ];

  const orderList = Array.isArray(wCfg.order) && wCfg.order.length ? wCfg.order : (['exams', 'results', 'honor', 'cards', 'sync', 'backup'] as WidgetCardId[]);
  const ordered = cards.slice().sort((a, b) => {
    const ia = orderList.indexOf(a.id);
    const ib = orderList.indexOf(b.id);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  const active = ordered.filter((c) => c.show);
  syncNativeWidgetIfAvailable(examsCnt, resCnt, avgPct);
  host.innerHTML = '';
  if (!active.length) {
    host.classList.add('hidden');
    return;
  }

  active.forEach((c) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hw-card ' + c.tone;
    btn.innerHTML =
      '<div class="hw-top"><span class="hw-ico">' + c.icon + '</span><strong class="hw-val">' + esc(c.metric) + '</strong></div>' +
      '<div class="hw-ttl">' + esc(c.title) + '</div>' +
      (wCfg.style !== 'compact' && wCfg.style !== 'minimal' ? '<div class="hw-sub">' + esc(c.sub) + '</div>' : '');
    btn.onclick = () => {
      triggerHapticPattern('interaction');
      playAppSound('click');
      c.run();
    };
    host.appendChild(btn);
  });
}

// ==================== 5. GLOBAL CUSTOM DESIGN, 3D DEPTH & MOTION ENGINE ====================
function darkenHex(hex: string, factor = 0.78): string {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#6B310B';
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function applyExperienceDesignAndMotion(): void {
  const exp = getExperienceSettings();
  const root = document.documentElement;
  const body = document.body;

  // 1. Custom Color Overrides (cleanly cleared when disabled so 20 built-in themes work untouched!)
  if (exp.design.customColorsEnabled && /^#[0-9a-fA-F]{6}$/.test(exp.design.primaryHex)) {
    const p1 = exp.design.primaryHex;
    const p2 = darkenHex(p1, 0.72);
    const ac = /^#[0-9a-fA-F]{6}$/.test(exp.design.accentHex) ? exp.design.accentHex : p1;
    root.style.setProperty('--primary', p1);
    root.style.setProperty('--primary-2', p2);
    root.style.setProperty('--accent', ac);
    root.style.setProperty('--btn-3d-grad', 'linear-gradient(180deg, ' + ac + ' 0%, ' + p1 + ' 55%, ' + p2 + ' 100%)');
  } else {
    root.style.removeProperty('--primary');
    root.style.removeProperty('--primary-2');
    root.style.removeProperty('--accent');
    root.style.removeProperty('--btn-3d-grad');
  }

  // 2. Shape Radius, Surface Style & 3D Depth Tokens
  const rad = Math.max(8, Math.min(28, Number(exp.design.radiusPx) || 18));
  root.style.setProperty('--radius', rad + 'px');
  root.style.setProperty('--radius-sm', Math.max(6, Math.round(rad * 0.72)) + 'px');
  body.setAttribute('data-surface', exp.design.surfaceStyle || 'elevated3d');
  body.setAttribute('data-depth', exp.design.depth3d || 'rich');
  body.classList.toggle('ui-3d', exp.design.depth3d !== 'off' && appState.settings.ui3dCards !== false);

  // 3. Motion Style, Speed & Reduced Motion Accessibility Guard
  const osReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reduced = exp.motion.reducedMotion || !exp.motion.enabled || osReduced;
  body.setAttribute('data-motion', reduced ? 'none' : (exp.motion.style || 'slide_rtl'));
  body.setAttribute('data-motion-speed', exp.motion.speed || 'normal');
  body.classList.toggle('reduced-motion', reduced);

  // 4. Custom Launcher/App Icon live favicon sync
  if (appState.settings.customLauncherIconDataUrl) {
    const fav = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (fav) fav.href = appState.settings.customLauncherIconDataUrl;
  }
}

export async function importCustomAppIconFile(file: File): Promise<{ ok: boolean; dataUrl?: string; error?: string }> {
  if (!file) return { ok: false, error: 'لم يُختر ملف صورة.' };
  if (!/^image\/(png|jpeg|webp)$/i.test(file.type || '')) {
    return { ok: false, error: 'اختر صورة PNG أو JPG أو WebP فقط (ممنوع SVG أو ملفات تنفيذية).' };
  }
  if (file.size > 2048 * 1024) return { ok: false, error: 'حجم الصورة يتجاوز 2 ميغابايت.' };

  const rawUrl = await new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || ''));
    fr.onerror = () => reject(new Error('تعذّرت قراءة ملف الصورة.'));
    fr.readAsDataURL(file);
  });

  // Validate real image decoding & resize cleanly to 256x256 square PNG (strips EXIF!)
  const cleanUrl = await new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth < 64 || img.naturalHeight < 64) {
        reject(new Error('أبعاد الصورة صغيرة جداً (الحد الأدنى 64×64 بكسل).'));
        return;
      }
      const cv = document.createElement('canvas');
      cv.width = 256;
      cv.height = 256;
      const ctx = cv.getContext('2d');
      if (!ctx) { reject(new Error('Canvas غير متاح.')); return; }
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const sx = (img.naturalWidth - side) / 2;
      const sy = (img.naturalHeight - side) / 2;
      ctx.drawImage(img, sx, sy, side, side, 0, 0, 256, 256);
      const out = cv.toDataURL('image/png');
      cv.width = 0;
      cv.height = 0;
      resolve(out);
    };
    img.onerror = () => reject(new Error('ملف الصورة تالف أو غير صالح.'));
    img.src = rawUrl;
  });

  appState.settings.customLauncherIconDataUrl = cleanUrl;
  appState.settings.schoolLogoDataUrl = cleanUrl;
  saveSettingsOnly();
  applyExperienceDesignAndMotion();
  return { ok: true, dataUrl: cleanUrl };
}

export function saveCustomThemePreset(name: string): CustomThemePreset {
  const exp = getExperienceSettings();
  const preset: CustomThemePreset = {
    id: 'THP_' + Date.now().toString(36),
    name: String(name || 'سمتي المخصّصة').trim().slice(0, 28) || 'سمتي المخصّصة',
    primary: exp.design.primaryHex,
    accent: exp.design.accentHex,
    radiusPx: exp.design.radiusPx,
    surfaceStyle: exp.design.surfaceStyle,
    depth3d: exp.design.depth3d
  };
  exp.design.customPresets = [preset, ...exp.design.customPresets.filter((p) => p.name !== preset.name)].slice(0, 10);
  appState.settings.experience = exp;
  saveSettingsOnly();
  return preset;
}

export function deleteCustomThemePreset(id: string): void {
  const exp = getExperienceSettings();
  exp.design.customPresets = exp.design.customPresets.filter((p) => p.id !== id);
  appState.settings.experience = exp;
  saveSettingsOnly();
}

export function resetExperienceDefaults(): void {
  appState.settings.experience = JSON.parse(JSON.stringify(DEFAULT_EXPERIENCE_SETTINGS)) as ExperienceSettings;
  appState.settings.customLauncherIconDataUrl = '';
  saveSettingsOnly();
  applyExperienceDesignAndMotion();
}


// ==================== 6. QUICK EXAM/STUDY REMINDER SCHEDULER ====================
let activeReminderTimer: ReturnType<typeof setTimeout> | null = null;
let activeReminderMeta: { title: string; fireAtMs: number } | null = null;

export function getActiveReminderLabel(): string {
  if (!activeReminderMeta) return 'لا يوجد تذكير مجدول حالياً';
  const remMin = Math.max(1, Math.ceil((activeReminderMeta.fireAtMs - Date.now()) / 60000));
  return '⏳ «' + activeReminderMeta.title + '» بعد ~' + remMin + ' دقيقة';
}

export function cancelQuickReminder(): void {
  if (activeReminderTimer !== null) {
    clearTimeout(activeReminderTimer);
    activeReminderTimer = null;
  }
  activeReminderMeta = null;
}

export function scheduleQuickReminder(
  minutes: number,
  title: string,
  onNavigate?: (tab: AppNotificationItem['targetTab']) => void,
  onFired?: () => void
): string {
  cancelQuickReminder();
  const mins = Math.max(1, Math.min(240, Math.round(Number(minutes) || 15)));
  const cleanTitle = String(title || 'تذكير مراجعة وتجهيز الاختبار').trim().slice(0, 60) || 'تذكير مراجعة وتجهيز الاختبار';
  const fireAtMs = Date.now() + mins * 60000;
  activeReminderMeta = { title: cleanTitle, fireAtMs };
  activeReminderTimer = setTimeout(() => {
    activeReminderTimer = null;
    activeReminderMeta = null;
    void dispatchSmartNotification({
      category: 'reminders',
      title: '⏰ تذكير مدرسة التوحيد',
      body: cleanTitle,
      targetTab: 'exams',
      onNavigate
    });
    onFired?.();
  }, mins * 60000);
  return getActiveReminderLabel();
}

// ==================== 7. WIDGET REORDERING & PRESET DUPLICATE/RENAME ====================
export function moveWidgetOrder(id: WidgetCardId, delta: -1 | 1): WidgetCardId[] {
  const exp = getExperienceSettings();
  const baseOrder: WidgetCardId[] = ['exams', 'results', 'honor', 'cards', 'sync', 'backup'];
  const cur: WidgetCardId[] = Array.isArray(exp.widgets.order) && exp.widgets.order.length
    ? exp.widgets.order.slice()
    : baseOrder.slice();
  baseOrder.forEach((k) => { if (!cur.includes(k)) cur.push(k); });
  const idx = cur.indexOf(id);
  const nextIdx = idx + delta;
  if (idx < 0 || nextIdx < 0 || nextIdx >= cur.length) return cur;
  [cur[idx], cur[nextIdx]] = [cur[nextIdx], cur[idx]];
  exp.widgets.order = cur;
  appState.settings.experience = exp;
  saveSettingsOnly();
  return cur;
}

export function duplicateCustomThemePreset(id: string): CustomThemePreset | null {
  const exp = getExperienceSettings();
  const src = exp.design.customPresets.find((p) => p.id === id);
  if (!src) return null;
  const copy: CustomThemePreset = {
    ...src,
    id: 'THP_' + Date.now().toString(36),
    name: (src.name + ' (نسخة)').slice(0, 28)
  };
  exp.design.customPresets = [copy, ...exp.design.customPresets].slice(0, 10);
  appState.settings.experience = exp;
  saveSettingsOnly();
  return copy;
}

export function renameCustomThemePreset(id: string, newName: string): boolean {
  const clean = String(newName || '').trim().slice(0, 28);
  if (!clean) return false;
  const exp = getExperienceSettings();
  const target = exp.design.customPresets.find((p) => p.id === id);
  if (!target) return false;
  target.name = clean;
  appState.settings.experience = exp;
  saveSettingsOnly();
  return true;
}

// ==================== 8. HONEST OPTIONAL NATIVE ANDROID PLUGIN BRIDGE ====================
interface TawhidNativeBridge {
  setLauncherIcon?: (opts: { alias: string }) => Promise<{ ok?: boolean }>;
  updateNativeWidget?: (opts: { exams: number; results: number; avgPct: number }) => Promise<void>;
}

function getTawhidNativeBridge(): TawhidNativeBridge | undefined {
  return (window as unknown as { Capacitor?: { Plugins?: { TawhidNative?: TawhidNativeBridge } } }).Capacitor?.Plugins?.TawhidNative;
}

export function syncNativeWidgetIfAvailable(exams: number, results: number, avgPct: number): void {
  try {
    const br = getTawhidNativeBridge();
    if (br && typeof br.updateNativeWidget === 'function') {
      void br.updateNativeWidget({ exams, results, avgPct }).catch(() => {});
    }
  } catch (_) {}
}

export async function trySwitchNativeLauncherIcon(aliasName: string): Promise<{ supported: boolean; ok: boolean }> {
  try {
    const br = getTawhidNativeBridge();
    if (br && typeof br.setLauncherIcon === 'function') {
      const r = await br.setLauncherIcon({ alias: aliasName });
      return { supported: true, ok: r?.ok !== false };
    }
  } catch (_) {}
  return { supported: false, ok: false };
}

export { DEFAULT_EXPERIENCE_SETTINGS };
