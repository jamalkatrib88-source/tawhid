import { appState, $, esc } from './state';
import { idbGet, idbPut } from './idb';
import { triggerBlobDownload, toast } from './native-bridge';
import { Haptics, ImpactStyle } from '@capacitor/haptics';


export interface TawhidNativeApi {
  getDeviceCapabilitiesJson?: () => string;
  playNativeSound?: (category: string, volumePct: number) => string;
  vibrateNative?: (patternCsv: string, amplitude: number) => boolean;
  showNativeNotification?: (category: string, title: string, body: string, targetTab: string) => boolean;
  requestNotificationPermission?: () => void;
  openNotificationSettings?: () => void;
  scheduleNativeReminder?: (reqCode: number, title: string, body: string, triggerAtMs: number, targetTab: string) => boolean;
  cancelNativeReminder?: (reqCode: number) => boolean;
  setLauncherIcon?: (aliasName: string) => boolean;
  syncWidgetData?: (schoolName: string, examsCount: number, resultsCount: number, avgPct: number, topStudent: string) => boolean;
  syncWidgetDataEx?: (schoolName: string, examsCount: number, resultsCount: number, avgPct: number, topStudent: string, nextReminder: string) => boolean;
}

export interface NativeDeviceCapabilities {
  isNativeAndroid: boolean;
  sdkInt: number;
  hasVibrator: boolean;
  hasAmplitudeControl: boolean;
  ringerMode: 'normal' | 'vibrate' | 'silent';
  dndActive: boolean;
  notifPermGranted: boolean;
  activeAlias: string;
}

function getNativeBridge(): TawhidNativeApi | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { TawhidNative?: TawhidNativeApi };
  return w.TawhidNative || null;
}

export function getNativeDeviceCapabilities(): NativeDeviceCapabilities {
  const nb = getNativeBridge();
  if (nb && typeof nb.getDeviceCapabilitiesJson === 'function') {
    try {
      const parsed = JSON.parse(nb.getDeviceCapabilitiesJson()) as Partial<NativeDeviceCapabilities>;
      return {
        isNativeAndroid: Boolean(parsed.isNativeAndroid),
        sdkInt: Number(parsed.sdkInt) || 0,
        hasVibrator: Boolean(parsed.hasVibrator),
        hasAmplitudeControl: Boolean(parsed.hasAmplitudeControl),
        ringerMode: parsed.ringerMode === 'silent' || parsed.ringerMode === 'vibrate' ? parsed.ringerMode : 'normal',
        dndActive: Boolean(parsed.dndActive),
        notifPermGranted: Boolean(parsed.notifPermGranted),
        activeAlias: String(parsed.activeAlias || 'AliasIcon01')
      };
    } catch (_) {}
  }
  return {
    isNativeAndroid: false,
    sdkInt: 0,
    hasVibrator: typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function',
    hasAmplitudeControl: false,
    ringerMode: 'normal',
    dndActive: false,
    notifPermGranted: typeof Notification !== 'undefined' && Notification.permission === 'granted',
    activeAlias: 'AliasIcon01'
  };
}

export function openNativeNotificationSettings(): boolean {
  const nb = getNativeBridge();
  if (nb && typeof nb.openNotificationSettings === 'function') {
    try { nb.openNotificationSettings(); return true; } catch (_) {}
  }
  return false;
}

export function syncNativeAndroidWidgets(): boolean {
  const nb = getNativeBridge();
  if (!nb || (typeof nb.syncWidgetData !== 'function' && typeof nb.syncWidgetDataEx !== 'function')) return false;
  try {
    const examsCnt = (appState.exams || []).length;
    const resList = appState.results || [];
    const avg = resList.length
      ? Math.round(resList.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / resList.length)
      : 0;
    const topStu = resList.slice().sort((a, b) => (Number(b.percentage) || 0) - (Number(a.percentage) || 0))[0]?.studentName || '';
    const nowMs = Date.now();
    const nextRem = (activeReminders || []).filter((x) => x.dueAt > nowMs).sort((a, b) => a.dueAt - b.dueAt)[0]?.title || '';
    const school = appState.settings.schoolName || 'مدرسة التوحيد';
    if (typeof nb.syncWidgetDataEx === 'function') {
      return Boolean(nb.syncWidgetDataEx(school, examsCnt, resList.length, avg, topStu, nextRem));
    }
    return Boolean(nb.syncWidgetData?.(school, examsCnt, resList.length, avg, topStu));
  } catch (_) {
    return false;
  }
}

export type SoundTonePackId = 'classic_warm' | 'modern_digital' | 'calm_edu' | 'festive_gold' | 'academic_crisp' | 'nature_soft';
export type SoundEventCategory = 'nav' | 'click' | 'success' | 'warn' | 'error' | 'notif' | 'reminder';
export type VibrationPatternId = 'short' | 'double' | 'triple' | 'long' | 'gentle' | 'strong' | 'custom';
export type NotifCategoryId = 'exam_results' | 'sync_status' | 'reminders' | 'system_alerts';
export type WidgetStyleId = 'compact' | 'medium' | 'large' | 'minimal' | 'detailed' | 'transparent';
export type WidgetSlotId = 'pulse_kpi' | 'quick_actions' | 'top_students' | 'reminders_card';
export type MotionStyleId = 'slide' | 'vertical' | 'fade' | 'none';
export type MotionSpeedId = 'fast' | 'normal' | 'smooth';
export type SurfaceStyleId = 'modern' | 'premium3d' | 'glass' | 'neumorphic' | 'material' | 'flat' | 'classic' | 'crisp' | 'elevated' | 'soft';

export interface NotificationInboxItem {
  id: string;
  category: NotifCategoryId;
  title: string;
  body: string;
  targetTab: 'home' | 'studio' | 'exams' | 'results' | 'settings';
  ts: number;
  read: boolean;
}

export interface QuickReminderItem {
  id: string;
  title: string;
  dueAt: number;
  targetTab: 'home' | 'studio' | 'exams' | 'results' | 'settings';
}

export interface CustomThemePreset {
  id: string;
  name: string;
  primary: string;
  accent: string;
  bg: string;
  surface: string;
  radiusPx: number;
  depth3d: 0 | 1 | 2 | 3;
  surfaceStyle: SurfaceStyleId;
  createdAt: number;
}

export interface ExperienceSettings {
  audioEnabled: boolean;
  audioVolume: number;
  audioPack: SoundTonePackId;
  audioCats: Record<SoundEventCategory, boolean>;
  customAudioDataUrl: string;
  customAudioName: string;

  notifEnabled: boolean;
  notifBannerEnabled: boolean;
  notifSystemEnabled: boolean;
  quietHoursEnabled: boolean;
  quietStartHour: number;
  quietEndHour: number;
  notifCats: Record<NotifCategoryId, { enabled: boolean; sound: boolean; vibrate: boolean }>;

  vibEnabled: boolean;
  vibInteractions: boolean;
  vibNotifications: boolean;
  vibAlerts: boolean;
  vibPattern: VibrationPatternId;
  vibCustomPattern: string;
  vibIntensity: number;

  widgetsEnabled: boolean;
  widgetStyle: WidgetStyleId;
  widgetRadiusPx: number;
  widgetOpacity: number;
  widgetOrder: WidgetSlotId[];
  widgetVisible: Record<WidgetSlotId, boolean>;

  activeLauncherIconId: string;
  customIconDataUrl: string;

  customColorsEnabled: boolean;
  colPrimary: string;
  colAccent: string;
  colBg: string;
  colSurface: string;
  radiusPx: number;
  depth3d: 0 | 1 | 2 | 3;
  surfaceStyle: SurfaceStyleId;

  motionStyle: MotionStyleId;
  motionSpeed: MotionSpeedId;
  reducedMotion: boolean;
  litePerfMode?: boolean;
}

export interface LauncherIconEntry {
  id: string;
  alias: string;
  name: string;
  styleTag: string;
  path: string;
}

export const SOUND_TONE_PACKS: Array<{ id: SoundTonePackId; name: string; wave: OscillatorType; baseHz: number }> = [
  { id: 'classic_warm',   name: 'الكلاسيكي الدافئ',   wave: 'sine',     baseHz: 523.25 },
  { id: 'modern_digital', name: 'الرقمي العصري',      wave: 'triangle', baseHz: 587.33 },
  { id: 'calm_edu',       name: 'الهادئ التربوي',     wave: 'sine',     baseHz: 440.0  },
  { id: 'festive_gold',   name: 'الاحتفالي الذهبي',   wave: 'triangle', baseHz: 659.25 },
  { id: 'academic_crisp', name: 'الأكاديمي الرصين',   wave: 'sine',     baseHz: 493.88 },
  { id: 'nature_soft',    name: 'الطبيعي اللطيف',     wave: 'sine',     baseHz: 392.0  }
];

export const VIBRATION_PATTERNS: Array<{ id: VibrationPatternId; name: string; ms: number[] }> = [
  { id: 'short',  name: 'نبضة قصيرة (Short)',       ms: [24] },
  { id: 'double', name: 'نبضتان (Double)',          ms: [28, 45, 28] },
  { id: 'triple', name: 'ثلاث نبضات (Triple)',      ms: [24, 38, 24, 38, 32] },
  { id: 'long',   name: 'نبضة طويلة (Long)',        ms: [90] },
  { id: 'gentle', name: 'استجابة ناعمة (Gentle)',   ms: [14] },
  { id: 'strong', name: 'تنبيه قوي (Strong)',       ms: [70, 50, 95] },
  { id: 'custom', name: 'نمط مخصّص (Custom)',       ms: [35, 50, 35] }
];

export const LAUNCHER_ICON_GALLERY: LauncherIconEntry[] = [
  { id: 'ic_01', alias: 'AliasIcon01', name: 'هلال ومصحف ذهبي',    styleTag: 'ملكي 3D',  path: './launcher-icons/01_hilal_mushaf_gold.png' },
  { id: 'ic_02', alias: 'AliasIcon02', name: 'هلال ومصحف زمردي',   styleTag: 'زمردي 3D', path: './launcher-icons/02_hilal_mushaf_emerald.png' },
  { id: 'ic_03', alias: 'AliasIcon03', name: 'هلال أوبسيديان',     styleTag: 'داكن فاخر',path: './launcher-icons/03_hilal_mushaf_obsidian.png' },
  { id: 'ic_04', alias: 'AliasIcon04', name: 'هلال كوبالت نيون',   styleTag: 'عصري',     path: './launcher-icons/04_hilal_mushaf_cobalt.png' },
  { id: 'ic_05', alias: 'AliasIcon05', name: 'قبة ومئذنة ذهبية',   styleTag: 'إسلامي',   path: './launcher-icons/05_dome_minaret_gold.png' },
  { id: 'ic_06', alias: 'AliasIcon06', name: 'قبة ومئذنة زمردية',  styleTag: 'أندلسي',   path: './launcher-icons/06_dome_minaret_emerald.png' },
  { id: 'ic_07', alias: 'AliasIcon07', name: 'قبة ومئذنة فيروزية', styleTag: 'هادئ',     path: './launcher-icons/07_dome_minaret_teal.png' },
  { id: 'ic_08', alias: 'AliasIcon08', name: 'قبة ومئذنة قرمزية',  styleTag: 'دافئ',     path: './launcher-icons/08_dome_minaret_crimson.png' },
  { id: 'ic_09', alias: 'AliasIcon09', name: 'قلم وكتاب ذهبي',     styleTag: 'تعليمي',   path: './launcher-icons/09_qalam_book_gold.png' },
  { id: 'ic_10', alias: 'AliasIcon10', name: 'قلم وكتاب كحلي',     styleTag: 'أكاديمي',  path: './launcher-icons/10_qalam_book_navy.png' },
  { id: 'ic_11', alias: 'AliasIcon11', name: 'قلم وكتاب زيتوني',   styleTag: 'طبيعي',    path: './launcher-icons/11_qalam_book_olive.png' },
  { id: 'ic_12', alias: 'AliasIcon12', name: 'قلم وكتاب بنفسجي',   styleTag: 'ملوّن',    path: './launcher-icons/12_qalam_book_plum.png' },
  { id: 'ic_13', alias: 'AliasIcon13', name: 'قوس وفانوس ذهبي',    styleTag: 'تراثي',    path: './launcher-icons/13_arch_lantern_gold.png' },
  { id: 'ic_14', alias: 'AliasIcon14', name: 'قوس وفانوس زمردي',   styleTag: 'رمضاني',   path: './launcher-icons/14_arch_lantern_emerald.png' },
  { id: 'ic_15', alias: 'AliasIcon15', name: 'قوس وفانوس سماوي',   styleTag: 'فاتح',     path: './launcher-icons/15_arch_lantern_sky.png' },
  { id: 'ic_16', alias: 'AliasIcon16', name: 'قوس وفانوس ياقوتي',  styleTag: 'فاخر',     path: './launcher-icons/16_arch_lantern_ruby.png' },
  { id: 'ic_17', alias: 'AliasIcon17', name: 'مخطوطة وهلال ذهبي',  styleTag: 'كلاسيكي',  path: './launcher-icons/17_scroll_hilal_gold.png' },
  { id: 'ic_18', alias: 'AliasIcon18', name: 'مخطوطة وهلال زمردي', styleTag: 'أنيق',     path: './launcher-icons/18_scroll_hilal_emerald.png' },
  { id: 'ic_19', alias: 'AliasIcon19', name: 'ميزان الحكمة ذهبي',  styleTag: 'متدرّج',   path: './launcher-icons/19_mizan_wisdom_gold.png' },
  { id: 'ic_20', alias: 'AliasIcon20', name: 'ميزان الحكمة فيروزي',styleTag: 'مينيمال',  path: './launcher-icons/20_mizan_wisdom_teal.png' }
];

const EXP_SETTINGS_KEY = 'neon_titan_exp_v4';
const EXP_INBOX_KEY = 'neon_titan_inbox_v4';
const EXP_PRESETS_KEY = 'neon_titan_presets_v4';
const EXP_REMINDERS_KEY = 'neon_titan_reminders_v4';

export function defaultExperienceSettings(): ExperienceSettings {
  return {
    audioEnabled: false,
    audioVolume: 0.45,
    audioPack: 'classic_warm',
    audioCats: { nav: true, click: false, success: true, warn: true, error: true, notif: true, reminder: true },
    customAudioDataUrl: '',
    customAudioName: '',

    notifEnabled: true,
    notifBannerEnabled: true,
    notifSystemEnabled: false,
    quietHoursEnabled: false,
    quietStartHour: 22,
    quietEndHour: 7,
    notifCats: {
      exam_results:  { enabled: true, sound: true, vibrate: true },
      sync_status:   { enabled: true, sound: false, vibrate: false },
      reminders:     { enabled: true, sound: true, vibrate: true },
      system_alerts: { enabled: true, sound: true, vibrate: true }
    },

    vibEnabled: true,
    vibInteractions: true,
    vibNotifications: true,
    vibAlerts: true,
    vibPattern: 'short',
    vibCustomPattern: '35,55,35',
    vibIntensity: 180,

    widgetsEnabled: false,
    widgetStyle: 'medium',
    widgetRadiusPx: 18,
    widgetOpacity: 1,
    widgetOrder: ['pulse_kpi', 'quick_actions', 'top_students', 'reminders_card'],
    widgetVisible: { pulse_kpi: true, quick_actions: true, top_students: true, reminders_card: true },

    activeLauncherIconId: 'ic_01',
    customIconDataUrl: '',

    customColorsEnabled: false,
    colPrimary: '#B45309',
    colAccent: '#D97706',
    colBg: '#F6EFE2',
    colSurface: '#FFFDF8',
    radiusPx: 16,
    depth3d: 2,
    surfaceStyle: 'modern',

    motionStyle: 'slide',
    motionSpeed: 'normal',
    reducedMotion: false,
    litePerfMode: false
  };
}

let expCfg: ExperienceSettings = defaultExperienceSettings();
let notifInbox: NotificationInboxItem[] = [];
let customPresets: CustomThemePreset[] = [];
let activeReminders: QuickReminderItem[] = [];
let reminderTimers: Record<string, ReturnType<typeof setTimeout>> = {};
let audioCtx: AudioContext | null = null;
let lastPlayedAt: Record<string, number> = {};
let bannerHideTimer: ReturnType<typeof setTimeout> | null = null;
let navCallback: ((tabId: string) => void) | null = null;

export function registerExperienceNavigator(fn: (tabId: string) => void): void {
  navCallback = fn;
}

export function getExperienceSettings(): ExperienceSettings {
  return expCfg;
}

export function listNotificationInbox(): NotificationInboxItem[] {
  return notifInbox.slice();
}

export function listCustomThemePresets(): CustomThemePreset[] {
  return customPresets.slice();
}

export function listActiveReminders(): QuickReminderItem[] {
  return activeReminders.slice();
}

export function computeHexContrast(fgHex: string, bgHex: string): number {
  const parse = (h: string): [number, number, number] => {
    const clean = String(h || '#000000').replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
    const n = parseInt(full, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const lum = (hex: string) => {
    const [r, g, b] = parse(hex).map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const l1 = lum(fgHex);
  const l2 = lum(bgHex);
  return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
}

let expSaveTimer: ReturnType<typeof setTimeout> | null = null;

async function persistExperienceSettings(immediate = false): Promise<void> {
  if (immediate) {
    if (expSaveTimer) { clearTimeout(expSaveTimer); expSaveTimer = null; }
    await idbPut('kv', { key: EXP_SETTINGS_KEY, cfg: expCfg, updatedAt: Date.now() }).catch(() => {});
    return;
  }
  if (expSaveTimer) clearTimeout(expSaveTimer);
  expSaveTimer = setTimeout(() => {
    expSaveTimer = null;
    void idbPut('kv', { key: EXP_SETTINGS_KEY, cfg: expCfg, updatedAt: Date.now() }).catch(() => {});
  }, 280);
}

export function flushExperienceSettingsNow(): void {
  if (expSaveTimer) {
    clearTimeout(expSaveTimer);
    expSaveTimer = null;
    void idbPut('kv', { key: EXP_SETTINGS_KEY, cfg: expCfg, updatedAt: Date.now() }).catch(() => {});
  }
}

async function persistInbox(): Promise<void> {
  await idbPut('kv', { key: EXP_INBOX_KEY, list: notifInbox.slice(0, 30), updatedAt: Date.now() }).catch(() => {});
}

async function persistPresets(): Promise<void> {
  await idbPut('kv', { key: EXP_PRESETS_KEY, list: customPresets.slice(0, 15), updatedAt: Date.now() }).catch(() => {});
}

async function persistReminders(): Promise<void> {
  await idbPut('kv', { key: EXP_REMINDERS_KEY, list: activeReminders.slice(0, 15), updatedAt: Date.now() }).catch(() => {});
}

export async function initExperienceEngine(): Promise<void> {
  try {
    const saved = await idbGet<{ key: string; cfg?: Partial<ExperienceSettings> }>('kv', EXP_SETTINGS_KEY);
    if (saved?.cfg) {
      const def = defaultExperienceSettings();
      expCfg = {
        ...def,
        ...saved.cfg,
        audioCats: { ...def.audioCats, ...(saved.cfg.audioCats || {}) },
        notifCats: { ...def.notifCats, ...(saved.cfg.notifCats || {}) },
        widgetVisible: { ...def.widgetVisible, ...(saved.cfg.widgetVisible || {}) },
        widgetOrder: Array.isArray(saved.cfg.widgetOrder) && saved.cfg.widgetOrder.length ? saved.cfg.widgetOrder : def.widgetOrder
      };
    }
    const ib = await idbGet<{ key: string; list?: NotificationInboxItem[] }>('kv', EXP_INBOX_KEY);
    if (Array.isArray(ib?.list)) notifInbox = ib.list;
    const pr = await idbGet<{ key: string; list?: CustomThemePreset[] }>('kv', EXP_PRESETS_KEY);
    if (Array.isArray(pr?.list)) customPresets = pr.list;
    const rm = await idbGet<{ key: string; list?: QuickReminderItem[] }>('kv', EXP_REMINDERS_KEY);
    if (Array.isArray(rm?.list)) {
      const now = Date.now();
      activeReminders = rm.list.filter((x) => x.dueAt > now);
      activeReminders.forEach((item) => armReminderTimer(item));
    }
  } catch (_) {}

  const nativeCap = getNativeDeviceCapabilities();
  if (nativeCap.isNativeAndroid && nativeCap.activeAlias) {
    const matched = LAUNCHER_ICON_GALLERY.find((x) => x.alias === nativeCap.activeAlias);
    if (matched) expCfg.activeLauncherIconId = matched.id;
  }
  applyExperienceDesignAndMotion();
  applyActiveAppIconVisual();
}

// ==================== 1. AUDIO ENGINE (WEB AUDIO SYNTH + CUSTOM AUDIO + BACKGROUND LIFECYCLE) ====================
function getAudioContextSafe(): AudioContext | null {
  try {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) audioCtx = new Ctor();
    if (audioCtx.state === 'suspended') void audioCtx.resume().catch(() => {});
    return audioCtx;
  } catch (_) {
    return null;
  }
}

export function suspendAudioEngineForBackground(): void {
  if (audioCtx && audioCtx.state === 'running') {
    void audioCtx.suspend().catch(() => {});
  }
}


export function isWithinQuietHours(now = new Date()): boolean {
  if (!expCfg.quietHoursEnabled) return false;
  const h = now.getHours();
  const s = Math.max(0, Math.min(23, Number(expCfg.quietStartHour) || 22));
  const e = Math.max(0, Math.min(23, Number(expCfg.quietEndHour) || 7));
  if (s === e) return false;
  return s < e ? (h >= s && h < e) : (h >= s || h < e);
}

export function playAppSound(cat: SoundEventCategory, forceTest = false): boolean {
  if (!forceTest && (!expCfg.audioEnabled || !expCfg.audioCats[cat] || isWithinQuietHours())) return false;
  const now = Date.now();
  if (!forceTest && now - (lastPlayedAt[cat] || 0) < 90) return false;
  lastPlayedAt[cat] = now;

  const nb = getNativeBridge();
  if (nb && typeof nb.playNativeSound === 'function' && !expCfg.customAudioDataUrl) {
    try {
      const nativeRes = nb.playNativeSound(cat, Math.round(expCfg.audioVolume * 100));
      if (nativeRes === 'muted_by_system') return false;
      if (nativeRes === 'played_ringtone' || nativeRes === 'played_tone') return true;
    } catch (_) {}
  }

  if ((cat === 'notif' || cat === 'reminder') && expCfg.customAudioDataUrl) {
    try {
      const el = new Audio(expCfg.customAudioDataUrl);
      el.volume = Math.max(0.05, Math.min(1, expCfg.audioVolume));
      void el.play().catch(() => {});
      return true;
    } catch (_) {}
  }

  const ctx = getAudioContextSafe();
  if (!ctx) return false;
  const pack = SOUND_TONE_PACKS.find((p) => p.id === expCfg.audioPack) || SOUND_TONE_PACKS[0];
  const vol = Math.max(0.04, Math.min(0.85, expCfg.audioVolume * 0.45));

  const seqMap: Record<SoundEventCategory, Array<{ mult: number; dur: number; delay: number }>> = {
    click:    [{ mult: 1.0, dur: 0.045, delay: 0 }],
    nav:      [{ mult: 0.9, dur: 0.055, delay: 0 }, { mult: 1.15, dur: 0.06, delay: 0.05 }],
    success:  [{ mult: 1.0, dur: 0.08, delay: 0 }, { mult: 1.25, dur: 0.09, delay: 0.08 }, { mult: 1.5, dur: 0.14, delay: 0.17 }],
    warn:     [{ mult: 0.85, dur: 0.11, delay: 0 }, { mult: 0.72, dur: 0.13, delay: 0.12 }],
    error:    [{ mult: 0.68, dur: 0.12, delay: 0 }, { mult: 0.56, dur: 0.16, delay: 0.13 }],
    notif:    [{ mult: 1.12, dur: 0.09, delay: 0 }, { mult: 1.42, dur: 0.15, delay: 0.10 }],
    reminder: [{ mult: 1.0, dur: 0.11, delay: 0 }, { mult: 1.25, dur: 0.11, delay: 0.13 }, { mult: 1.5, dur: 0.18, delay: 0.26 }]
  };

  try {
    const t0 = ctx.currentTime;
    for (const note of seqMap[cat]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = pack.wave;
      osc.frequency.setValueAtTime(pack.baseHz * note.mult, t0 + note.delay);
      gain.gain.setValueAtTime(0.0001, t0 + note.delay);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + note.delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + note.delay + note.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0 + note.delay);
      osc.stop(t0 + note.delay + note.dur + 0.02);
    }
    return true;
  } catch (_) {
    return false;
  }
}

export async function importCustomAlertAudioFile(file: File): Promise<string> {
  if (!/^audio\/(mpeg|mp3|wav|x-wav|ogg|mp4|aac|webm)$/i.test(file.type || '')) {
    throw new Error('صيغة الصوت غير مدعومة — اختر MP3 أو WAV أو OGG أو M4A.');
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('حجم ملف الصوت يتجاوز الحد الآمن (2 ميغابايت).');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || ''));
    fr.onerror = () => reject(new Error('تعذّرت قراءة ملف الصوت.'));
    fr.readAsDataURL(file);
  });
  expCfg.customAudioDataUrl = dataUrl;
  expCfg.customAudioName = file.name.slice(0, 36);
  await persistExperienceSettings();
  return expCfg.customAudioName;
}

export async function clearCustomAlertAudio(): Promise<void> {
  expCfg.customAudioDataUrl = '';
  expCfg.customAudioName = '';
  await persistExperienceSettings();
}

// ==================== 2. VIBRATION & HAPTICS ENGINE ====================
export function parseCustomVibrationPattern(raw: string): number[] {
  const nums = String(raw || '')
    .split(/[^0-9]+/)
    .map((x) => parseInt(x, 10))
    .filter((n) => Number.isFinite(n) && n >= 10 && n <= 400)
    .slice(0, 7);
  return nums.length ? nums : [35, 50, 35];
}

export function getVibrationCapabilities(): { hasNavigatorVibrate: boolean; supportsAmplitude: boolean; summaryAr: string } {
  const cap = getNativeDeviceCapabilities();
  if (cap.isNativeAndroid) {
    return {
      hasNavigatorVibrate: cap.hasVibrator,
      supportsAmplitude: cap.hasAmplitudeControl,
      summaryAr: !cap.hasVibrator
        ? 'هذا الجهاز لا يحتوي على محرك اهتزاز فعلي.'
        : (cap.hasAmplitudeControl
            ? 'محرك Android الأصلي نشط (API ' + cap.sdkInt + ') — يدعم الأنماط المتعددة والتحكم الحقيقي في الشدة ✓'
            : 'محرك Android الأصلي نشط (API ' + cap.sdkInt + ') — يدعم الأنماط المتعددة (الجهاز لا يدعم تعديل شدة السعة).')
    };
  }
  const hasNav = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  return {
    hasNavigatorVibrate: hasNav,
    supportsAmplitude: false,
    summaryAr: hasNav
      ? 'الاهتزاز مدعوم عبر المتصفح (يعمل محرك VibratorManager + الشدة الكامل داخل تطبيق Android APK).'
      : 'المتصفح الحالي لا يكشف محرك اهتزاز — سيعمل المحرك الأصلي تلقائياً عند التثبيت على هاتف Android.'
  };
}

export function triggerHapticPattern(
  patternId?: VibrationPatternId,
  channel: 'interactions' | 'notifications' | 'alerts' = 'interactions',
  forceTest = false
): boolean {
  if (!forceTest) {
    if (!expCfg.vibEnabled || isWithinQuietHours()) return false;
    if (channel === 'interactions' && !expCfg.vibInteractions) return false;
    if (channel === 'notifications' && !expCfg.vibNotifications) return false;
    if (channel === 'alerts' && !expCfg.vibAlerts) return false;
  }
  const pid = patternId || expCfg.vibPattern;
  const ms = pid === 'custom'
    ? parseCustomVibrationPattern(expCfg.vibCustomPattern)
    : (VIBRATION_PATTERNS.find((p) => p.id === pid)?.ms || [24]);

  let fired = false;
  const nb = getNativeBridge();
  if (nb && typeof nb.vibrateNative === 'function') {
    try {
      if (nb.vibrateNative(ms.join(','), expCfg.vibIntensity || 180)) return true;
    } catch (_) {}
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      fired = Boolean(navigator.vibrate(ms));
    }
  } catch (_) {}
  try {
    const style = pid === 'strong' || pid === 'long' ? ImpactStyle.Heavy : (pid === 'gentle' ? ImpactStyle.Light : ImpactStyle.Medium);
    void Haptics.impact({ style }).catch(() => {});
    fired = true;
  } catch (_) {}
  return fired;
}

// ==================== 3. SMART NOTIFICATION CENTER & REMINDERS ====================
export function getSystemNotificationStatus(): { supported: boolean; permission: string; labelAr: string } {
  const cap = getNativeDeviceCapabilities();
  if (cap.isNativeAndroid) {
    const ringerNote = cap.dndActive
      ? ' • وضع عدم الإزعاج (DND) نشط في النظام'
      : (cap.ringerMode !== 'normal' ? (' • وضع الهاتف: ' + (cap.ringerMode === 'silent' ? 'صامت' : 'اهتزاز')) : '');
    return {
      supported: true,
      permission: cap.notifPermGranted ? 'granted' : 'denied',
      labelAr: cap.notifPermGranted
        ? ('إشعارات Android الأصلية (4 قنوات) مفعّلة ✓ (API ' + cap.sdkInt + ')' + ringerNote)
        : ('إذن الإشعارات (POST_NOTIFICATIONS) غير ممنوح — اضغط «طلب إذن النظام» أو «إعدادات القنوات»' + ringerNote)
    };
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { supported: false, permission: 'unsupported', labelAr: 'إشعارات الويب غير مدعومة هنا — يعمل شريط الإشعارات الداخلي بالكامل.' };
  }
  const perm = Notification.permission;
  const map: Record<string, string> = {
    granted: 'الإذن ممنوح ✓ (تحترم الإشعارات وضع الصامت وعدم الإزعاج في النظام)',
    denied: 'الإذن مرفوض من إعدادات النظام — يمكنك تفعيله من إعدادات التطبيق في Android',
    default: 'لم يُطلب الإذن بعد — اضغط «طلب إذن الإشعارات»'
  };
  return { supported: true, permission: perm, labelAr: map[perm] || perm };
}

export async function requestSystemNotificationPermission(): Promise<string> {
  const nb = getNativeBridge();
  if (nb && typeof nb.requestNotificationPermission === 'function') {
    try { nb.requestNotificationPermission(); return 'requested_native'; } catch (_) {}
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    const res = await Notification.requestPermission();
    expCfg.notifSystemEnabled = res === 'granted';
    await persistExperienceSettings();
    return res;
  } catch (_) {
    return 'denied';
  }
}

export function showSmartNotificationBanner(item: NotificationInboxItem): void {
  const el = $('smart-notif-banner');
  if (!el) return;
  el.innerHTML =
    '<div class="snb-main" style="cursor:pointer;flex:1;min-width:0;">' +
      '<div class="snb-ttl">' + esc(item.title) + '</div>' +
      '<div class="snb-body">' + esc(item.body) + '</div>' +
    '</div>' +
    '<button id="snb-close-btn" class="btn btn-outline btn-xs" type="button" aria-label="إغلاق الإشعار">✕</button>';
  el.querySelector('.snb-main')?.addEventListener('click', () => {
    el.classList.add('hidden');
    navCallback?.(item.targetTab);
  });
  el.querySelector('#snb-close-btn')?.addEventListener('click', () => {
    el.classList.add('hidden');
  });
  el.classList.remove('hidden');
  if (bannerHideTimer) clearTimeout(bannerHideTimer);
  bannerHideTimer = setTimeout(() => el.classList.add('hidden'), 5200);
}

export function dispatchSmartNotification(opts: {
  category: NotifCategoryId;
  title: string;
  body: string;
  targetTab?: 'home' | 'studio' | 'exams' | 'results' | 'settings';
  forcePreview?: boolean;
}): void {
  const catCfg = expCfg.notifCats[opts.category];
  if (!opts.forcePreview && (!expCfg.notifEnabled || !catCfg?.enabled)) return;

  const entry: NotificationInboxItem = {
    id: 'NTF_' + Date.now().toString(36),
    category: opts.category,
    title: opts.title,
    body: opts.body,
    targetTab: opts.targetTab || 'home',
    ts: Date.now(),
    read: false
  };
  notifInbox = [entry, ...notifInbox].slice(0, 30);
  void persistInbox();

  if (expCfg.notifBannerEnabled || opts.forcePreview) {
    showSmartNotificationBanner(entry);
  }
  const quiet = !opts.forcePreview && isWithinQuietHours();
  if (!quiet && (catCfg?.sound || opts.forcePreview)) {
    playAppSound(opts.category === 'reminders' ? 'reminder' : 'notif', Boolean(opts.forcePreview));
  }
  if (!quiet && (catCfg?.vibrate || opts.forcePreview)) {
    triggerHapticPattern(undefined, 'notifications', Boolean(opts.forcePreview));
  }
  const nb = getNativeBridge();
  if (nb && typeof nb.showNativeNotification === 'function') {
    try {
      nb.showNativeNotification(opts.category, entry.title, entry.body, entry.targetTab);
    } catch (_) {}
  } else if (expCfg.notifSystemEnabled && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      const n = new Notification(entry.title, { body: entry.body, icon: './icon-512.png' });
      n.onclick = () => { window.focus(); navCallback?.(entry.targetTab); };
    } catch (_) {}
  }
}

export async function clearNotificationInbox(): Promise<void> {
  notifInbox = [];
  await persistInbox();
}

function armReminderTimer(item: QuickReminderItem): void {
  const delay = Math.max(1000, item.dueAt - Date.now());
  if (reminderTimers[item.id]) clearTimeout(reminderTimers[item.id]);
  reminderTimers[item.id] = setTimeout(() => {
    delete reminderTimers[item.id];
    activeReminders = activeReminders.filter((x) => x.id !== item.id);
    void persistReminders();
    dispatchSmartNotification({
      category: 'reminders',
      title: '⏰ تذكير مجدول',
      body: item.title,
      targetTab: item.targetTab
    });
  }, Math.min(delay, 2147483000));
}

export async function scheduleQuickReminder(title: string, delayMinutes: number, targetTab: QuickReminderItem['targetTab'] = 'exams'): Promise<QuickReminderItem> {
  const mins = Math.max(0.25, Math.min(1440, Number(delayMinutes) || 15));
  const item: QuickReminderItem = {
    id: 'REM_' + Date.now().toString(36),
    title: String(title || 'مراجعة الاختبارات والنتائج').trim().slice(0, 80),
    dueAt: Date.now() + Math.round(mins * 60000),
    targetTab
  };
  activeReminders = [item, ...activeReminders].slice(0, 10);
  armReminderTimer(item);
  const nb = getNativeBridge();
  if (nb && typeof nb.scheduleNativeReminder === 'function') {
    const reqCode = Math.abs(item.dueAt % 1000000);
    try { nb.scheduleNativeReminder(reqCode, '⏰ تذكير مدرسة التوحيد', item.title, item.dueAt, item.targetTab); } catch (_) {}
  }
  await persistReminders();
  return item;
}

export async function cancelQuickReminder(id: string): Promise<void> {
  if (reminderTimers[id]) {
    clearTimeout(reminderTimers[id]);
    delete reminderTimers[id];
  }
  const targetRem = activeReminders.find((x) => x.id === id);
  if (targetRem) {
    const nb = getNativeBridge();
    if (nb && typeof nb.cancelNativeReminder === 'function') {
      try { nb.cancelNativeReminder(Math.abs(targetRem.dueAt % 1000000)); } catch (_) {}
    }
  }
  activeReminders = activeReminders.filter((x) => x.id !== id);
  await persistReminders();
}

// ==================== 4. LIVE INTERACTIVE WIDGETS (#home-widgets-rack) ====================
export function renderHomeLiveWidgets(): void {
  syncNativeAndroidWidgets();
  const rack = $('home-widgets-rack');
  if (!rack) return;
  if (!expCfg.widgetsEnabled) {
    rack.classList.add('hidden');
    rack.innerHTML = '';
    return;
  }
  rack.classList.remove('hidden');
  rack.dataset.wstyle = expCfg.widgetStyle;
  rack.style.setProperty('--wid-rad', expCfg.widgetRadiusPx + 'px');
  rack.style.setProperty('--wid-op', String(expCfg.widgetOpacity));

  const examsCnt = (appState.exams || []).length;
  const resCnt = (appState.results || []).length;
  const avg = resCnt
    ? Math.round((appState.results || []).reduce((s, r) => s + (Number(r.percentage) || 0), 0) / resCnt)
    : 0;
  const topStudent = (appState.results || []).slice().sort((a, b) => (b.percentage || 0) - (a.percentage || 0))[0];

  const blocks: Record<WidgetSlotId, string> = {
    pulse_kpi:
      '<div class="nt-widget-card" data-slot="pulse_kpi">' +
        '<div class="nt-w-hd"><strong>📊 ودجت الإحصاء السريع</strong><span class="badge b-primary">' + avg + '% متوسط</span></div>' +
        '<div class="nt-w-kpis">' +
          '<div><b>' + examsCnt + '</b><span>اختبار</span></div>' +
          '<div><b>' + resCnt + '</b><span>نتيجة</span></div>' +
          '<div><b>' + activeReminders.length + '</b><span>تذكير</span></div>' +
        '</div>' +
      '</div>',
    quick_actions:
      '<div class="nt-widget-card" data-slot="quick_actions">' +
        '<div class="nt-w-hd"><strong>⚡ ودجت الوصول الفوري</strong></div>' +
        '<div class="nt-w-acts">' +
          '<button class="btn btn-primary btn-xs" type="button" onclick="App.goTab(\'exams\')">+ اختبار</button>' +
          '<button class="btn btn-gold btn-xs" type="button" onclick="App.goTab(\'studio\')">🎨 بطاقة</button>' +
          '<button class="btn btn-success btn-xs" type="button" onclick="App.openDemoAwardStudio()">🏆 تكريم</button>' +
          '<button class="btn btn-outline btn-xs" type="button" onclick="App.goTab(\'results\')">📊 نتائج</button>' +
        '</div>' +
      '</div>',
    top_students:
      '<div class="nt-widget-card" data-slot="top_students">' +
        '<div class="nt-w-hd"><strong>🏆 ودجت متصدّر الصف</strong><button class="btn btn-outline btn-xs" type="button" onclick="App.goTab(\'results\')">الكل</button></div>' +
        '<div class="nt-w-body">' +
          (topStudent
            ? '<strong>' + esc(topStudent.studentName) + '</strong> — <bdi dir="ltr">' + topStudent.percentage + '%</bdi> (' + esc(topStudent.examTitle) + ')'
            : '<span class="muted">سيظهر هنا اسم الطالب الأعلى علامة فور وصول النتائج.</span>') +
        '</div>' +
      '</div>',
    reminders_card:
      '<div class="nt-widget-card" data-slot="reminders_card">' +
        '<div class="nt-w-hd"><strong>🔔 ودجت التذكيرات والإشعارات</strong><button class="btn btn-outline btn-xs" type="button" onclick="App.goTab(\'settings\');App.setSettingsView(\'exp\')">إدارة</button></div>' +
        '<div class="nt-w-body">' +
          (activeReminders.length
            ? '⏰ ' + esc(activeReminders[0].title) + ' (' + new Date(activeReminders[0].dueAt).toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' }) + ')'
            : '<span class="muted">لا توجد تذكيرات نشطة — أضف تذكيراً سريعاً من مركز التخصيص.</span>') +
        '</div>' +
      '</div>'
  };

  const html = expCfg.widgetOrder
    .filter((slot) => expCfg.widgetVisible[slot])
    .map((slot) => blocks[slot] || '')
    .join('');
  rack.innerHTML = html || '<div class="muted" style="font-size:0.74rem;text-align:center;">جميع الودجات مخفية — فعّلها من «6. الصوت والتجربة 3D».</div>';
}

export async function moveWidgetOrder(slot: WidgetSlotId, delta: -1 | 1): Promise<void> {
  const ord = expCfg.widgetOrder.slice();
  const idx = ord.indexOf(slot);
  const nx = idx + delta;
  if (idx < 0 || nx < 0 || nx >= ord.length) return;
  [ord[idx], ord[nx]] = [ord[nx], ord[idx]];
  expCfg.widgetOrder = ord;
  await persistExperienceSettings();
  renderHomeLiveWidgets();
}

// ==================== 5. DYNAMIC APP ICON ENGINE (20 3D ICONS + CUSTOM UPLOAD + NATIVE HOOK) ====================
export function trySwitchNativeLauncherIcon(aliasName: string): boolean {
  try {
    const win = window as unknown as { TawhidNative?: { setLauncherIcon?: (a: string) => boolean } };
    if (win.TawhidNative && typeof win.TawhidNative.setLauncherIcon === 'function') {
      return Boolean(win.TawhidNative.setLauncherIcon(aliasName));
    }
  } catch (_) {}
  return false;
}

export function applyActiveAppIconVisual(): void {
  const chosen = LAUNCHER_ICON_GALLERY.find((x) => x.id === expCfg.activeLauncherIconId) || LAUNCHER_ICON_GALLERY[0];
  const src = expCfg.customIconDataUrl || chosen.path;
  const emblem = document.querySelector<HTMLElement>('.brand-emblem');
  if (emblem) {
    emblem.innerHTML = '<img src="' + src + '" alt="شعار مدرسة التوحيد" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block;" />';
  }
  const fav = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (fav) fav.href = src;
}

export async function selectAppLauncherIcon(iconId: string): Promise<{ nativeSwitched: boolean; label: string }> {
  const entry = LAUNCHER_ICON_GALLERY.find((x) => x.id === iconId) || LAUNCHER_ICON_GALLERY[0];
  expCfg.activeLauncherIconId = entry.id;
  expCfg.customIconDataUrl = '';
  await persistExperienceSettings(true);
  applyActiveAppIconVisual();
  const nativeSwitched = trySwitchNativeLauncherIcon(entry.alias);
  return { nativeSwitched, label: entry.name };
}

export async function importCustomAppIconFile(file: File): Promise<void> {
  if (!/^image\/(png|jpeg|webp)$/i.test(file.type || '')) {
    throw new Error('صيغة الأيقونة غير مدعومة — استخدم PNG أو JPG أو WebP فقط.');
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('حجم الصورة يتجاوز 2 ميغابايت.');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || ''));
    fr.onerror = () => reject(new Error('تعذّرت قراءة ملف الصورة.'));
    fr.readAsDataURL(file);
  });
  await new Promise<void>((resolve, reject) => {
    const im = new Image();
    im.onload = () => {
      if (im.width < 64 || im.height < 64) reject(new Error('أبعاد الأيقونة صغيرة جداً (الحد الأدنى 64×64 بكسل).'));
      else resolve();
    };
    im.onerror = () => reject(new Error('ملف الصورة تالف أو غير صالح.'));
    im.src = dataUrl;
  });
  expCfg.customIconDataUrl = dataUrl;
  await persistExperienceSettings();
  applyActiveAppIconVisual();
}

// ==================== 6. VISUAL CUSTOMIZATION, 3D DEPTH, MOTION & PRESETS CRUD ====================
export function applyExperienceDesignAndMotion(): void {
  const root = document.documentElement;
  const body = document.body;

  root.style.setProperty('--nt-radius', expCfg.radiusPx + 'px');
  body.dataset.depth3d = String(expCfg.depth3d);
  body.dataset.surfaceStyle = expCfg.surfaceStyle;
  body.dataset.motionStyle = expCfg.motionStyle;
  body.dataset.motionSpeed = expCfg.motionSpeed;
  body.classList.toggle('reduced-motion', Boolean(expCfg.reducedMotion || expCfg.litePerfMode));
  body.classList.toggle('lite-perf-mode', Boolean(expCfg.litePerfMode));

  if (expCfg.customColorsEnabled) {
    const isDarkSurf = computeHexContrast('#FFFFFF', expCfg.colSurface) > computeHexContrast('#111827', expCfg.colSurface);
    const isDarkPri = computeHexContrast('#FFFFFF', expCfg.colPrimary) >= computeHexContrast('#111827', expCfg.colPrimary);
    root.style.setProperty('--primary', expCfg.colPrimary);
    root.style.setProperty('--primary-txt', isDarkPri ? '#FFFFFF' : '#0F172A');
    root.style.setProperty('--accent', expCfg.colAccent);
    root.style.setProperty('--bg', expCfg.colBg);
    root.style.setProperty('--surface', expCfg.colSurface);
    root.style.setProperty('--surface-2', isDarkSurf ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.04)');
    root.style.setProperty('--text', isDarkSurf ? '#F8FAFC' : '#0F172A');
    root.style.setProperty('--muted', isDarkSurf ? '#CBD5E1' : '#475569');
  } else {
    ['--primary', '--primary-txt', '--accent', '--bg', '--surface', '--surface-2', '--text', '--muted'].forEach((prop) => {
      root.style.removeProperty(prop);
    });
  }
}

export async function updateExperienceConfig(patch: Partial<ExperienceSettings>): Promise<void> {
  expCfg = {
    ...expCfg,
    ...patch,
    audioCats: patch.audioCats ? { ...expCfg.audioCats, ...patch.audioCats } : expCfg.audioCats,
    notifCats: patch.notifCats ? { ...expCfg.notifCats, ...patch.notifCats } : expCfg.notifCats,
    widgetVisible: patch.widgetVisible ? { ...expCfg.widgetVisible, ...patch.widgetVisible } : expCfg.widgetVisible
  };
  applyExperienceDesignAndMotion();
  applyActiveAppIconVisual();
  renderHomeLiveWidgets();
  await persistExperienceSettings();
}

export async function saveCustomThemePreset(name: string): Promise<CustomThemePreset> {
  const p: CustomThemePreset = {
    id: 'THP_' + Date.now().toString(36),
    name: String(name || 'سمتي المخصّصة').trim().slice(0, 32),
    primary: expCfg.colPrimary,
    accent: expCfg.colAccent,
    bg: expCfg.colBg,
    surface: expCfg.colSurface,
    radiusPx: expCfg.radiusPx,
    depth3d: expCfg.depth3d,
    surfaceStyle: expCfg.surfaceStyle,
    createdAt: Date.now()
  };
  customPresets = [p, ...customPresets].slice(0, 15);
  await persistPresets();
  return p;
}

export async function applyCustomThemePreset(id: string): Promise<boolean> {
  const p = customPresets.find((x) => x.id === id);
  if (!p) return false;
  await updateExperienceConfig({
    customColorsEnabled: true,
    colPrimary: p.primary,
    colAccent: p.accent,
    colBg: p.bg,
    colSurface: p.surface,
    radiusPx: p.radiusPx,
    depth3d: p.depth3d,
    surfaceStyle: p.surfaceStyle
  });
  return true;
}

export async function duplicateCustomThemePreset(id: string): Promise<void> {
  const p = customPresets.find((x) => x.id === id);
  if (!p) return;
  const dup: CustomThemePreset = { ...p, id: 'THP_' + Date.now().toString(36), name: (p.name + ' (نسخة)').slice(0, 32), createdAt: Date.now() };
  customPresets = [dup, ...customPresets].slice(0, 15);
  await persistPresets();
}

export async function renameCustomThemePreset(id: string, newName: string): Promise<void> {
  const p = customPresets.find((x) => x.id === id);
  if (!p || !newName.trim()) return;
  p.name = newName.trim().slice(0, 32);
  await persistPresets();
}

export async function deleteCustomThemePreset(id: string): Promise<void> {
  customPresets = customPresets.filter((x) => x.id !== id);
  await persistPresets();
}

export async function resetExperienceDefaults(): Promise<void> {
  expCfg = defaultExperienceSettings();
  await persistExperienceSettings(true);
  applyExperienceDesignAndMotion();
  applyActiveAppIconVisual();
  renderHomeLiveWidgets();
}

export function exportExperienceSettingsJson(): void {
  const safe = JSON.stringify({ schema: 'neon-titan-v4-exp', settings: expCfg, presets: customPresets }, null, 2);
  triggerBlobDownload(new Blob([safe], { type: 'application/json;charset=utf-8' }), 'Tawhid_Experience_v71_' + Date.now() + '.json');
  toast('✅ تم تصدير إعدادات الصوت والمظهر والودجات بنجاح!', 'ok');
}

export async function importExperienceSettingsJson(rawJson: string): Promise<void> {
  let parsed: { schema?: string; settings?: Partial<ExperienceSettings>; presets?: CustomThemePreset[] };
  try {
    parsed = JSON.parse(rawJson) as { schema?: string; settings?: Partial<ExperienceSettings>; presets?: CustomThemePreset[] };
  } catch (_) {
    throw new Error('ملف الإعدادات تالف أو ليس بصيغة JSON صالحة.');
  }
  if (!parsed || parsed.schema !== 'neon-titan-v4-exp' || !parsed.settings) {
    throw new Error('ملف الإعدادات غير متوافق مع NEON TITAN v4.0.');
  }
  await updateExperienceConfig(parsed.settings);
  if (Array.isArray(parsed.presets)) {
    customPresets = parsed.presets.slice(0, 15);
    await persistPresets();
  }
}


export async function updateNotifCategoryConfig(
  cat: NotifCategoryId,
  patch: Partial<{ enabled: boolean; sound: boolean; vibrate: boolean }>
): Promise<void> {
  const cur = expCfg.notifCats[cat] || { enabled: true, sound: true, vibrate: true };
  await updateExperienceConfig({
    notifCats: {
      ...expCfg.notifCats,
      [cat]: { ...cur, ...patch }
    }
  });
}
