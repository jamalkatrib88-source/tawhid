import { loadCollectionWithMigration, persistCollectionAsync } from './storage-idb';
import type {
  AwardArchId,
  AwardTierThresholds,
  ExperienceSettings,
  ExamRecord,
  LevelId,
  DetectedLessonItem,
  PosterArchId,
  PosterSlide,
  Question,
  Roster,
  Settings,
  StudentProfileMeta,
  StudentResult,
  StudioProject,
  UploadedFile,
  AttendanceRecord
} from './types';

export const DEFAULT_AWARD_THRESHOLDS: AwardTierThresholds = {
  perfect: 100,
  excellence: 90,
  excellent: 80,
  veryGood: 70,
  good: 60,
  goodStart: 50,
  improvementDelta: 5
};

export const DEFAULT_EXPERIENCE_SETTINGS: ExperienceSettings = {
  audio: {
    enabled: true,
    volume: 0.55,
    tonePack: 'crystal',
    clicks: false,
    success: true,
    alerts: true,
    errors: true,
    navigation: false,
    hasCustomAudio: false,
    customAudioName: ''
  },
  notifications: {
    enabled: true,
    displayMode: 'banner',
    categories: {
      exam_results:  { enabled: true, sound: true,  vibrate: true },
      sync_status:   { enabled: true, sound: false, vibrate: false },
      backup_alerts: { enabled: true, sound: true,  vibrate: true },
      reminders:     { enabled: true, sound: true,  vibrate: true }
    }
  },
  vibration: {
    enabled: true,
    interactions: true,
    notifications: true,
    alerts: true,
    pattern: 'short',
    customPatternStr: '30,60,30'
  },
  widgets: {
    enabled: true,
    style: 'medium',
    radiusPx: 18,
    showExamQuick: true,
    showResultsPulse: true,
    showSyncStatus: true,
    showHonorQuick: true,
    showCardsQuick: true,
    showBackupStatus: false,
    order: ['exams', 'results', 'honor', 'cards', 'sync', 'backup']
  },
  design: {
    customColorsEnabled: false,
    primaryHex: '#9A430B',
    accentHex: '#D97706',
    radiusPx: 18,
    surfaceStyle: 'elevated3d',
    depth3d: 'rich',
    customPresets: []
  },
  motion: {
    enabled: true,
    style: 'slide_rtl',
    speed: 'normal',
    reducedMotion: false
  }
};

export function getExperienceSettings(): ExperienceSettings {
  const s = appState.settings.experience;
  return {
    audio: { ...DEFAULT_EXPERIENCE_SETTINGS.audio, ...(s?.audio || {}) },
    notifications: {
      ...DEFAULT_EXPERIENCE_SETTINGS.notifications,
      ...(s?.notifications || {}),
      categories: {
        exam_results:  { ...DEFAULT_EXPERIENCE_SETTINGS.notifications.categories.exam_results,  ...(s?.notifications?.categories?.exam_results || {}) },
        sync_status:   { ...DEFAULT_EXPERIENCE_SETTINGS.notifications.categories.sync_status,   ...(s?.notifications?.categories?.sync_status || {}) },
        backup_alerts: { ...DEFAULT_EXPERIENCE_SETTINGS.notifications.categories.backup_alerts, ...(s?.notifications?.categories?.backup_alerts || {}) },
        reminders:     { ...DEFAULT_EXPERIENCE_SETTINGS.notifications.categories.reminders,     ...(s?.notifications?.categories?.reminders || {}) }
      }
    },
    vibration: { ...DEFAULT_EXPERIENCE_SETTINGS.vibration, ...(s?.vibration || {}) },
    widgets: {
      ...DEFAULT_EXPERIENCE_SETTINGS.widgets,
      ...(s?.widgets || {}),
      order: Array.isArray(s?.widgets?.order) && s.widgets.order.length ? s.widgets.order : [...(DEFAULT_EXPERIENCE_SETTINGS.widgets.order || [])]
    },
    design: {
      ...DEFAULT_EXPERIENCE_SETTINGS.design,
      ...(s?.design || {}),
      customPresets: Array.isArray(s?.design?.customPresets) ? s.design.customPresets : []
    },
    motion: { ...DEFAULT_EXPERIENCE_SETTINGS.motion, ...(s?.motion || {}) }
  };
}

export const DEFAULTS: Settings = {
  schoolName: 'مدرسة التوحيد',
  signature: 'جمال خالد قطريب',
  scriptUrl: 'https://script.google.com/macros/s/AKfycbxqki77h-hXj0DL-xRaFDIuZ3NsSWdA9BqpH9ILVnXE4AEX8HberBvk4ap8fVK_9AXT/exec',
  portalUrl: 'https://jamalkatrib88-source.github.io/tawhid/',
  adminKey: '',
  geminiKey: '',
  useServerGeminiKey: false,
  connectionMode: 'relay',
  geminiModel: 'gemini-3.5-flash-lite',
  imageModel: 'gemini-3-pro-image-preview',
  lastWorkingModel: '',
  theme: 'royal-sand-3d',
  fontSize: 'md',
  ui3dCards: true,
  uiTransition: 'slide3d',
  uiPerfMode: false,
  uiSwipeTabs: true,
  autoBackupFreq: 'daily',
  dashboardPrefs: { quickLaunch: true, bento: true, pulse: true, recent: true },
  appPinHash: '',
  schoolLogoDataUrl: '',
  signatureDataUrl: '',
  teacherStyleNotes: '',
  strictGroundingDefault: true,
  dualHijriDate: true,
  showQrVerifyOnCert: true,
  defaultDurationMin: 15,
  defaultQCount: 8,
  defaultQTypes: 'mixed',
  defaultShowCard: true,
  defaultSlideCount: 'per_item',
  defaultPosterArch: 'swiss_editorial',
  defaultOptionCount: 4,
  defaultQuestionStyle: 'direct',
  defaultAllowBackNav: false,
  defaultPassMark: 60,
  customLevels: {
    L1: { label: 'المستوى التأسيسي (البراعم)', ageRange: '5 – 8 سنوات' },
    L2: { label: 'المستوى المتوسط (الأشبال)', ageRange: '9 – 11 سنة' },
    L3: { label: 'المستوى المتقدم (الروّاد)', ageRange: '12 سنة فما فوق' }
  },
  uiMode: 'simple',
  defaultQuestionLength: 'short',
  defaultDifficulty: 'balanced',
  defaultVocalizeL1: true,
  defaultShowTimer: true,
  defaultShowPoints: true,
  defaultShowExplanation: true,
  defaultShowFeedback: true,
  defaultShuffleQuestions: true,
  defaultShuffleOptions: true,
  defaultCertL1: 'sprout_garden',
  defaultCertL2: 'crystal_slab',
  defaultCertL3: 'royal_laurel',
  defaultRatio: '4:5',
  defaultFont: 'Cairo',
  defaultScrim: '0.7',
  perLevelCounts: { L1: 8, L2: 10, L3: 12 },
  customGradeLabels: {
    g90: 'ممتاز بامتياز',
    g80: 'ممتاز',
    g70: 'جيد جداً',
    g60: 'جيد',
    gLow: 'يحتاج متابعة'
  },
  exportQuality: '8k' as '2k' | '4k' | '8k',
  awardTierThresholds: { ...DEFAULT_AWARD_THRESHOLDS },
  requireAwardApproval: true,
  experience: JSON.parse(JSON.stringify(DEFAULT_EXPERIENCE_SETTINGS)) as ExperienceSettings,
  studioPresets: [
    { id: 'pre_islamic', name: 'شرعيات وتراث ذهبي', arch: 'heritage_gold', primary: '#D4A037', accent: '#FDE68A', font: 'Amiri', ratio: '4:5', scrim: '0.7' },
    { id: 'pre_sci', name: 'علوم ورياضيات عصري', arch: 'bento_modern', primary: '#2563EB', accent: '#38BDF8', font: 'IBM Plex Sans Arabic', ratio: '4:5', scrim: '0.7' },
    { id: 'pre_kids', name: 'براعم باستيل مبهج', arch: 'minimal_pastel', primary: '#0F766E', accent: '#F59E0B', font: 'Cairo', ratio: '1:1', scrim: '0.55' }
  ]
};


export function getPreferredExportQuality(overrideElId?: string): '2k' | '4k' | '8k' {
  const v = overrideElId ? ($<HTMLSelectElement>(overrideElId)?.value || '') : '';
  const raw = v || appState.settings.exportQuality || '8k';
  if (raw === '2k' || raw === '4k' || raw === '8k') return raw;
  return '8k';
}

export function resolveExportPixelRatio(W: number, H: number, quality: '2k' | '4k' | '8k'): number {
  const longest = Math.max(1, W, H);
  if (quality === '8k') return Math.max(3.2, Math.min(5.2, 5760 / longest));
  if (quality === '4k') return Math.max(2.6, Math.min(3.5, 3840 / longest));
  return Math.max(1.8, Math.min(2.2, 2400 / longest));
}

export function resolveGradeLabel(pct: number, fallback?: string): string {
  const g = appState.settings.customGradeLabels;
  if (g) {
    if (pct >= 90 && g.g90?.trim()) return g.g90.trim();
    if (pct >= 80 && g.g80?.trim()) return g.g80.trim();
    if (pct >= 70 && g.g70?.trim()) return g.g70.trim();
    if (pct >= (appState.settings.defaultPassMark || 60) && g.g60?.trim()) return g.g60.trim();
    if (g.gLow?.trim()) return g.gLow.trim();
  }
  return fallback || (pct >= 90 ? 'ممتاز' : pct >= 75 ? 'جيد جداً' : pct >= 60 ? 'جيد' : 'متابعة');
}

export const FALLBACK_MODELS = [
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-4-hydrogen'
];

export interface AppThemeMeta {
  id: string;
  name: string;
  desc: string;
  dot: string;
  dots: [string, string, string];
  status: string;
  dark: boolean;
}

export const THEMES: AppThemeMeta[] = [
  { id: 'royal-sand-3d',      name: 'رملي ذهبي ملكي 3D',  desc: 'الرملي الفاخر والذهبي الدافئ 3D',      dot: '#D97706', dots: ['#F59E0B', '#B45309', '#EFE6D5'], status: '#9A430B', dark: false },
  { id: 'ceramic-emerald-3d', name: 'خزفي زمردي 3D',      desc: 'أبيض خزفي نقي ولمسات زمردية بارزة',    dot: '#059669', dots: ['#10B981', '#047857', '#E6F4EE'], status: '#065F46', dark: false },
  { id: 'apricot-clay-3d',    name: 'مشمشي طيني 3D',      desc: 'طيني ناعم دافئ وأزرار مشمشية 3D',      dot: '#EA580C', dots: ['#FB923C', '#C2410C', '#FCECE2'], status: '#9A3412', dark: false },
  { id: 'sky-glass-3d',       name: 'سماوي زجاجي 3D',     desc: 'أزرق سماوي صافي بلمعان عصري 3D',       dot: '#0284C7', dots: ['#38BDF8', '#0369A1', '#E6F3FB'], status: '#075985', dark: false },
  { id: 'mint-breeze-3d',     name: 'نسيم النعناع 3D',    desc: 'نعناعي هادئ مريح للعين طوال اليوم',    dot: '#0D9488', dots: ['#2DD4BF', '#0F766E', '#E6F7F4'], status: '#115E59', dark: false },
  { id: 'lavender-silk-3d',   name: 'حرير اللافندر 3D',   desc: 'بنفسجي ناعم وبريق لؤلؤي عصري',         dot: '#7C3AED', dots: ['#A78BFA', '#6D28D9', '#F1EBFE'], status: '#5B21B6', dark: false },
  { id: 'coral-glow-3d',      name: 'شفق المرجان 3D',     desc: 'مرجاني حيوي مع سطوح عاجية صافية',      dot: '#E11D48', dots: ['#FB7185', '#BE123C', '#FDECEF'], status: '#9F1239', dark: false },
  { id: 'turquoise-water-3d', name: 'فيروزي مائي 3D',     desc: 'صفاء مائي ولمسات فيروزية نافرة 3D',    dot: '#0891B2', dots: ['#22D3EE', '#0E7490', '#E6F7FA'], status: '#155E75', dark: false },
  { id: 'harvard-ivory',      name: 'عاجي هارفارد 3D',    desc: 'عاجي أكاديمي ملكي بقرمزي عميق',        dot: '#6B0F1A', dots: ['#9B1B30', '#B88628', '#F6F1E7'], status: '#6B0F1A', dark: false },
  { id: 'daylight-pure',      name: 'النهار الصافي 3D',   desc: 'أبيض نقي مع كحلي أكاديمي متزن',        dot: '#1D4ED8', dots: ['#2563EB', '#0B1F3A', '#EEF3FA'], status: '#0B1F3A', dark: false },
  { id: 'sage-academic',      name: 'الزيتوني الأكاديمي', desc: 'أخضر زيتوني هادئ ومريح للدراسة',       dot: '#15803D', dots: ['#22C55E', '#166534', '#ECF4EE'], status: '#166534', dark: false },
  { id: 'warm-sand',          name: 'الرملي الأكاديمي',   desc: 'تباين دافئ نظيف بلمسات تركوازية',      dot: '#B45309', dots: ['#D97706', '#0F766E', '#F5F7FA'], status: '#92400E', dark: false },
  { id: 'obsidian-gold',      name: 'أوبسيديان والذهب',   desc: 'أسود فاخر مع إضاءة ذهبية ملكية',       dot: '#F5C451', dots: ['#F5C451', '#C8942E', '#191920'], status: '#070709', dark: true },
  { id: 'cobalt-2027',        name: 'كوبالت نيون 2027',   desc: 'كحلي ليلي عصري بسماوي مشرق',           dot: '#38BDF8', dots: ['#38BDF8', '#F5C451', '#13203B'], status: '#060B16', dark: true },
  { id: 'emerald-slate',      name: 'الزمرد المعماري',    desc: 'زمردي ليلي عميق ومريح للعين',          dot: '#34D399', dots: ['#34D399', '#F5C451', '#0F2E27'], status: '#041310', dark: true },
  { id: 'midnight-royal',     name: 'الكحلي الملكي',      desc: 'منتصف الليل الملكي بلمسات ذهبية',      dot: '#60A5FA', dots: ['#60A5FA', '#F5C451', '#19284C'], status: '#090E1E', dark: true },
  { id: 'oxford-royal',       name: 'أكسفورد الملكي',     desc: 'أكاديمي ليلي بذهب أكسفورد الأصيل',     dot: '#C9A227', dots: ['#F5C451', '#38BDF8', '#182C54'], status: '#0B162C', dark: true },
  { id: 'aurora-pro',         name: 'أورورا 2027 الفائق', desc: 'بنفسجي فضائي بوميض سماوي',             dot: '#A855F7', dots: ['#A855F7', '#38BDF8', '#18183A'], status: '#080818', dark: true },
  { id: 'espresso-gold-3d',   name: 'إسبريسو وذهب 3D',    desc: 'قهوة دافئة ليلية بلمعان ذهبي 3D',      dot: '#F59E0B', dots: ['#FBBF24', '#B45309', '#241811'], status: '#160E09', dark: true },
  { id: 'velvet-plum-3d',     name: 'مخمل التوت 3D',      desc: 'مخمل داكن أنيق بلمسة وردية ذهبية',     dot: '#F472B6', dots: ['#F472B6', '#F5C451', '#26142A'], status: '#140917', dark: true }
];

export const LEVEL_META: Array<{ id: LevelId; label: string; ageRange: string }> = [
  { id: 'L1', label: 'المستوى التأسيسي (البراعم)', ageRange: '5 – 8 سنوات' },
  { id: 'L2', label: 'المستوى المتوسط (الأشبال)', ageRange: '9 – 11 سنة' },
  { id: 'L3', label: 'المستوى المتقدم (الروّاد)', ageRange: '12 سنة فما فوق' }
];

export const LEVEL_NAMING_PRESETS: Array<{
  id: string;
  name: string;
  levels: Record<LevelId, { label: string; ageRange: string }>;
}> = [
  {
    id: 'pioneers',
    name: 'البراعم / الأشبال / الروّاد (موصى به)',
    levels: {
      L1: { label: 'المستوى التأسيسي (البراعم)', ageRange: '5 – 8 سنوات' },
      L2: { label: 'المستوى المتوسط (الأشبال)', ageRange: '9 – 11 سنة' },
      L3: { label: 'المستوى المتقدم (الروّاد)', ageRange: '12 سنة فما فوق' }
    }
  },
  {
    id: 'academic',
    name: 'التأسيسي / المتوسط / المتقدم (أكاديمي)',
    levels: {
      L1: { label: 'المستوى التأسيسي', ageRange: '5 – 8 سنوات' },
      L2: { label: 'المستوى المتوسط', ageRange: '9 – 11 سنة' },
      L3: { label: 'المستوى المتقدم', ageRange: '12 سنة فما فوق' }
    }
  },
  {
    id: 'youth',
    name: 'الناشئة / اليافعون / الشباب',
    levels: {
      L1: { label: 'فئة الناشئة', ageRange: '5 – 8 سنوات' },
      L2: { label: 'فئة اليافعين', ageRange: '9 – 11 سنة' },
      L3: { label: 'فئة الشباب', ageRange: '12 سنة فما فوق' }
    }
  },
  {
    id: 'mastery',
    name: 'المبتدئ / المتقن / الماهر',
    levels: {
      L1: { label: 'المستوى المبتدئ', ageRange: '5 – 8 سنوات' },
      L2: { label: 'المستوى المتقن', ageRange: '9 – 11 سنة' },
      L3: { label: 'المستوى الماهر', ageRange: '12 سنة فما فوق' }
    }
  },
  {
    id: 'light',
    name: 'النور / الضياء / المشكاة (تربوي)',
    levels: {
      L1: { label: 'حلقة النور', ageRange: '5 – 8 سنوات' },
      L2: { label: 'حلقة الضياء', ageRange: '9 – 11 سنة' },
      L3: { label: 'حلقة المشكاة', ageRange: '12 سنة فما فوق' }
    }
  },
  {
    id: 'sky',
    name: 'النجوم / الأقمار / الشموس',
    levels: {
      L1: { label: 'فئة النجوم', ageRange: '5 – 8 سنوات' },
      L2: { label: 'فئة الأقمار', ageRange: '9 – 11 سنة' },
      L3: { label: 'فئة الشموس', ageRange: '12 سنة فما فوق' }
    }
  },
  {
    id: 'growth',
    name: 'البذرة / الغرسة / الثمرة',
    levels: {
      L1: { label: 'مرحلة البذرة', ageRange: '5 – 8 سنوات' },
      L2: { label: 'مرحلة الغرسة', ageRange: '9 – 11 سنة' },
      L3: { label: 'مرحلة الثمرة', ageRange: '12 سنة فما فوق' }
    }
  },
  {
    id: 'tracks',
    name: 'المسار الأساسي / المعياري / الإثرائي',
    levels: {
      L1: { label: 'المسار الأساسي', ageRange: '5 – 8 سنوات' },
      L2: { label: 'المسار المعياري', ageRange: '9 – 11 سنة' },
      L3: { label: 'المسار الإثرائي', ageRange: '12 سنة فما فوق' }
    }
  },
  {
    id: 'circles',
    name: 'الحلقة الأولى / الثانية / الثالثة',
    levels: {
      L1: { label: 'الحلقة الأولى', ageRange: '5 – 8 سنوات' },
      L2: { label: 'الحلقة الثانية', ageRange: '9 – 11 سنة' },
      L3: { label: 'الحلقة الثالثة', ageRange: '12 سنة فما فوق' }
    }
  },
  {
    id: 'grades',
    name: 'الصفوف الدنيا / الوسطى / العليا',
    levels: {
      L1: { label: 'الصفوف الدنيا', ageRange: '5 – 8 سنوات' },
      L2: { label: 'الصفوف الوسطى', ageRange: '9 – 11 سنة' },
      L3: { label: 'الصفوف العليا', ageRange: '12 سنة فما فوق' }
    }
  },
  {
    id: 'sections',
    name: 'الشعبة أ / الشعبة ب / الشعبة ج',
    levels: {
      L1: { label: 'الشعبة أ', ageRange: 'المجموعة الأولى' },
      L2: { label: 'الشعبة ب', ageRange: 'المجموعة الثانية' },
      L3: { label: 'الشعبة ج', ageRange: 'المجموعة الثالثة' }
    }
  },
  {
    id: 'tiers',
    name: 'الفئة الصغرى / المتوسطة / الكبرى',
    levels: {
      L1: { label: 'الفئة الصغرى', ageRange: '5 – 8 سنوات' },
      L2: { label: 'الفئة المتوسطة', ageRange: '9 – 11 سنة' },
      L3: { label: 'الفئة الكبرى', ageRange: '12 سنة فما فوق' }
    }
  }
];

export function getActiveLevelMeta(): Array<{ id: LevelId; label: string; ageRange: string }> {
  const custom = appState.settings.customLevels;
  return LEVEL_META.map((base) => {
    const c = custom?.[base.id];
    return {
      id: base.id,
      label: (c?.label || '').trim() || base.label,
      ageRange: (c?.ageRange || '').trim() || base.ageRange
    };
  });
}

export const POSTER_ARCHS: Array<{ id: PosterArchId; tag: string; name: string; desc: string; g: string; light: boolean; previewSvg: string }> = [
  {
    id: 'keynote_3d', tag: 'APPLE / 3D', name: 'ستيج Apple Keynote 3D', desc: 'مشهد 3D علوي + زجاج معتم حقيقي + تباين بصري',
    g: 'linear-gradient(145deg,#050B18 0%,#0E234E 65%,#2563EB 155%)', light: false,
    previewSvg: '<svg viewBox="0 0 120 52" width="100%" height="44"><defs><radialGradient id="g1" cx="28%" cy="35%" r="60%"><stop offset="0%" stop-color="#38BDF8" stop-opacity="0.7"/><stop offset="100%" stop-color="#050B18" stop-opacity="0"/></radialGradient></defs><rect width="120" height="52" rx="6" fill="url(#g1)"/><circle cx="30" cy="17" r="10" fill="#F5C451" opacity="0.82"/><rect x="52" y="8" width="60" height="7" rx="3" fill="#FFF"/><rect x="66" y="19" width="46" height="4" rx="2" fill="#94A3B8"/><rect x="6" y="31" width="52" height="16" rx="5" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.28)"/><rect x="62" y="31" width="52" height="16" rx="5" fill="rgba(255,255,255,0.12)" stroke="rgba(245,196,81,0.5)"/></svg>'
  },
  {
    id: 'swiss_editorial', tag: 'SWISS GRID', name: 'مونوغراف سويسري (Pentagram)', desc: 'ورق عاجي + فراغ تنفّس 38% + أرقام مجلات ضخمة',
    g: 'linear-gradient(145deg,#FBF8F1 0%,#F0E7D5 100%)', light: true,
    previewSvg: '<svg viewBox="0 0 120 52" width="100%" height="44"><rect x="6" y="5" width="108" height="4" fill="#6B0F1A"/><text x="112" y="21" font-size="10" font-weight="900" fill="#1B1612" text-anchor="end">عنوان تحريري</text><line x1="6" y1="26" x2="114" y2="26" stroke="#B88628" stroke-width="1"/><text x="112" y="38" font-size="9" font-weight="900" fill="#6B0F1A" text-anchor="end">01</text><line x1="64" y1="35" x2="96" y2="35" stroke="#1B1612" stroke-width="2"/><text x="54" y="38" font-size="9" font-weight="900" fill="#B88628" text-anchor="end">02</text><line x1="8" y1="35" x2="38" y2="35" stroke="#1B1612" stroke-width="2"/><line x1="6" y1="45" x2="114" y2="45" stroke="#D5C7AD"/></svg>'
  },
  {
    id: 'visual_explainer', tag: 'DUAL CODING', name: 'إنفوغرافيك علمي (Kurzgesagt)', desc: 'ترميز بصري مزدوج + أيقونات متجهة + إبراز ذكي',
    g: 'linear-gradient(145deg,#0B1026 0%,#1E1B4B 65%,#7C3AED 160%)', light: false,
    previewSvg: '<svg viewBox="0 0 120 52" width="100%" height="44"><circle cx="20" cy="14" r="14" fill="#38BDF8" opacity="0.22"/><circle cx="102" cy="40" r="16" fill="#E879F9" opacity="0.22"/><rect x="10" y="8" width="100" height="8" rx="4" fill="#FDE68A" opacity="0.9"/><circle cx="96" cy="30" r="6" fill="#38BDF8"/><rect x="64" y="27" width="24" height="5" rx="2.5" fill="#FFF"/><circle cx="48" cy="30" r="6" fill="#34D399"/><rect x="16" y="27" width="24" height="5" rx="2.5" fill="#FFF"/><rect x="16" y="42" width="88" height="4" rx="2" fill="rgba(255,255,255,0.28)"/></svg>'
  },
  {
    id: 'arabic_editorial', tag: 'NEWSROOM', name: 'إنفوغرافيك تحريري عربي', desc: 'أسلوب غرف الأخبار الوثائقية + شريط هوية جريء',
    g: 'linear-gradient(145deg,#0F172A 0%,#1E293B 70%,#E11D48 165%)', light: false,
    previewSvg: '<svg viewBox="0 0 120 52" width="100%" height="44"><rect x="111" y="6" width="4" height="40" rx="2" fill="#F43F5E"/><rect x="44" y="7" width="62" height="7" rx="2" fill="#FFF"/><rect x="8" y="7" width="28" height="14" rx="4" fill="#F43F5E"/><rect x="8" y="26" width="98" height="9" rx="3" fill="rgba(255,255,255,0.12)"/><rect x="8" y="38" width="98" height="8" rx="3" fill="rgba(255,255,255,0.08)"/></svg>'
  },
  {
    id: 'heritage_gold', tag: 'MUSEUM ART', name: 'المخطوطة الذهبية التراثية', desc: 'أرابيسك متجه دقيق + خط Amiri المشكّل بكمال HarfBuzz',
    g: 'linear-gradient(145deg,#120C06 0%,#2E1F0D 70%,#D4A037 165%)', light: false,
    previewSvg: '<svg viewBox="0 0 120 52" width="100%" height="44"><rect x="4" y="4" width="112" height="44" rx="4" fill="none" stroke="#F5C451" stroke-width="1.5"/><rect x="8" y="8" width="104" height="36" rx="2" fill="none" stroke="rgba(245,196,81,0.35)"/><polygon points="60,11 64,19 72,19 66,24 68,32 60,27 52,32 54,24 48,19 56,19" fill="#F5C451" opacity="0.45"/><line x1="22" y1="38" x2="98" y2="38" stroke="#FDE68A" stroke-width="2"/></svg>'
  },
  {
    id: 'visual_roadmap', tag: 'FLOW / MAP', name: 'المسار البصري والعقد المضيئة', desc: 'خطوات متصلة بصرياً للمسارات والمقارنات والترتيب',
    g: 'linear-gradient(145deg,#041A17 0%,#0B3B33 70%,#10B981 165%)', light: false,
    previewSvg: '<svg viewBox="0 0 120 52" width="100%" height="44"><path d="M98 11 C60 11, 60 26, 22 26 C60 26, 60 41, 98 41" fill="none" stroke="#34D399" stroke-width="2.5"/><circle cx="98" cy="11" r="5" fill="#F5C451"/><circle cx="22" cy="26" r="5" fill="#38BDF8"/><circle cx="98" cy="41" r="5" fill="#34D399"/><rect x="34" y="7" width="54" height="8" rx="4" fill="rgba(255,255,255,0.14)"/><rect x="34" y="37" width="54" height="8" rx="4" fill="rgba(255,255,255,0.14)"/></svg>'
  },
  {
    id: 'bento_modern', tag: 'BENTO PRO', name: 'شبكة Bento العصرية (Apple)', desc: 'بطاقات هندسية غير متماثلة + توازن بصري فائق ونظيف',
    g: 'linear-gradient(145deg,#F8FAFC 0%,#E2E8F0 100%)', light: true,
    previewSvg: '<svg viewBox="0 0 120 52" width="100%" height="44"><rect x="6" y="6" width="62" height="22" rx="7" fill="#0F172A"/><rect x="72" y="6" width="42" height="22" rx="7" fill="#38BDF8"/><rect x="6" y="32" width="38" height="14" rx="6" fill="#FFFFFF" stroke="#CBD5E1"/><rect x="48" y="32" width="66" height="14" rx="6" fill="#FEF3C7" stroke="#F59E0B"/></svg>'
  },
  {
    id: 'minimal_pastel', tag: 'SOFT EDU', name: 'باستيل تعليمي هادئ', desc: 'ألوان تربوية مريحة للعين + مساحات تنفّس مثالية للطلاب',
    g: 'linear-gradient(145deg,#FFF7ED 0%,#ECFDF5 55%,#EFF6FF 100%)', light: true,
    previewSvg: '<svg viewBox="0 0 120 52" width="100%" height="44"><rect x="8" y="7" width="104" height="10" rx="5" fill="#0F766E"/><rect x="8" y="22" width="49" height="22" rx="8" fill="#FEF3C7"/><rect x="63" y="22" width="49" height="22" rx="8" fill="#DBEAFE"/></svg>'
  },
  {
    id: 'bold_typo', tag: 'POSTER BOLD', name: 'تايبوغرافي جريء (المجلة)', desc: 'عناوين ضخمة وتباين صارخ بأسلوب الملصقات الإبداعية',
    g: 'linear-gradient(145deg,#18181B 0%,#27272A 75%,#FACC15 170%)', light: false,
    previewSvg: '<svg viewBox="0 0 120 52" width="100%" height="44"><rect x="6" y="6" width="108" height="14" rx="3" fill="#FACC15"/><rect x="6" y="25" width="52" height="20" rx="4" fill="rgba(255,255,255,0.12)"/><rect x="62" y="25" width="52" height="20" rx="4" fill="rgba(255,255,255,0.12)"/></svg>'
  },
  {
    id: 'dark_neon_pro', tag: 'CYBER 2027', name: 'نيون احترافي داكن', desc: 'توهّج سيان وبنفسجي هادئ للعلوم والتقنية والرياضيات',
    g: 'linear-gradient(145deg,#050712 0%,#120B2E 65%,#06B6D4 165%)', light: false,
    previewSvg: '<svg viewBox="0 0 120 52" width="100%" height="44"><rect x="8" y="7" width="104" height="9" rx="4" fill="#22D3EE" opacity="0.9"/><rect x="8" y="22" width="49" height="22" rx="7" fill="rgba(34,211,238,0.12)" stroke="#22D3EE"/><rect x="63" y="22" width="49" height="22" rx="7" fill="rgba(168,85,247,0.14)" stroke="#A855F7"/></svg>'
  },
  {
    id: 'infographic_ribbon', tag: 'INFO RIBBON', name: 'أشرطة الإنفوغرافيك الملوّنة', desc: 'بطاقات بيضاء صافية بأشرطة لونية جانبية جريئة للقراءة السريعة',
    g: 'linear-gradient(145deg,#FFFFFF 0%,#EFF6FF 100%)', light: true,
    previewSvg: '<svg viewBox="0 0 120 52" width="100%" height="44"><rect x="8" y="6" width="104" height="10" rx="5" fill="#1D4ED8"/><rect x="105" y="21" width="7" height="11" rx="2" fill="#10B981"/><rect x="8" y="21" width="95" height="11" rx="4" fill="#FFF" stroke="#CBD5E1"/><rect x="105" y="36" width="7" height="11" rx="2" fill="#F59E0B"/><rect x="8" y="36" width="95" height="11" rx="4" fill="#FFF" stroke="#CBD5E1"/></svg>'
  },
  {
    id: 'chalkboard_pro', tag: 'CLASSROOM', name: 'السبورة الصفية الذكية', desc: 'سبورة صفية خضراء داكنة مع طبشور أبيض وذهبي واضح ومحبّب للطلاب',
    g: 'linear-gradient(145deg,#0D2818 0%,#163D27 70%,#0A1F13 100%)', light: false,
    previewSvg: '<svg viewBox="0 0 120 52" width="100%" height="44"><rect x="4" y="4" width="112" height="44" rx="5" fill="#133422" stroke="#B45309" stroke-width="3"/><rect x="16" y="11" width="88" height="7" rx="3" fill="#FDE68A"/><rect x="16" y="24" width="40" height="16" rx="4" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.45)" stroke-dasharray="3 2"/><rect x="64" y="24" width="40" height="16" rx="4" fill="rgba(255,255,255,0.08)" stroke="rgba(253,230,138,0.55)" stroke-dasharray="3 2"/></svg>'
  },
  {
    id: 'disney_story', tag: 'DISNEY / PIXAR', name: 'عالم الحكاية الملهمة (ديزني)', desc: 'تلال وغيمات ناعمة وأشعة شمس دافئة وبطاقات عضوية مرنة محبّبة للطلاب',
    g: 'linear-gradient(145deg,#BAE6FD 0%,#FEF9C3 50%,#A7F3D0 100%)', light: true,
    previewSvg: '<svg viewBox="0 0 120 52" width="100%" height="44"><rect width="120" height="52" rx="8" fill="#E0F2FE"/><circle cx="22" cy="14" r="9" fill="#FACC15"/><path d="M0 38 Q35 26 70 38 T120 35 L120 52 L0 52 Z" fill="#34D399"/><rect x="18" y="16" width="84" height="22" rx="11" fill="#FFFFFF" stroke="#FDE047" stroke-width="1.5"/></svg>'
  },
  {
    id: 'adobe_fluid', tag: 'ADOBE FLUID', name: 'الموجة الإبداعية السائلة (أدوبي)', desc: 'أمواج حريرية متداخلة بألوان عصرية وبطاقات منحنية مرنة بلا زوايا حادة',
    g: 'linear-gradient(145deg,#1E1B4B 0%,#4C1D95 55%,#EC4899 145%)', light: false,
    previewSvg: '<svg viewBox="0 0 120 52" width="100%" height="44"><rect width="120" height="52" rx="8" fill="#1E1B4B"/><path d="M0 16 C40 4, 80 28, 120 12 L120 0 L0 0 Z" fill="#EC4899" opacity="0.55"/><path d="M0 44 C40 30, 80 54, 120 38 L120 52 L0 52 Z" fill="#22D3EE" opacity="0.5"/><rect x="14" y="14" width="92" height="24" rx="12" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.35)"/></svg>'
  }
];

export type AwardArchCat = 'all' | 'encourage' | 'honor' | 'badges';

export const AWARD_ARCHS: Array<{ id: AwardArchId; name: string; cat: Exclude<AwardArchCat, 'all'> }> = [
  { id: 'exam_perfect_100',     name: '💯 العلامة الكاملة (100%)',         cat: 'encourage' },
  { id: 'exam_excellence_90',   name: '🌟 تفوّق متميز (90–99%)',           cat: 'encourage' },
  { id: 'exam_excellent_80',    name: '🏅 أداء ممتاز (80–89%)',            cat: 'encourage' },
  { id: 'exam_very_good_70',    name: '📈 أداء جيد جداً (70–79%)',         cat: 'encourage' },
  { id: 'exam_good_60',         name: '✅ أداء جيد (60–69%)',              cat: 'encourage' },
  { id: 'exam_good_start_50',   name: '🌱 بداية موفّقة (50–59%)',          cat: 'encourage' },
  { id: 'exam_encourage_low',   name: '💪 تشجيع على التعلم والمحاولة',     cat: 'encourage' },
  { id: 'exam_improvement_up',  name: '🚀 بطاقة التحسن عن الاختبار السابق', cat: 'encourage' },
  { id: 'exam_perseverance',    name: '🔄 بطاقة المثابرة والعودة أقوى',    cat: 'encourage' },
  { id: 'exam_completion',      name: '🎯 بطاقة إنجاز وإكمال الاختبار',    cat: 'encourage' },

  { id: 'sprout_garden',        name: '✨ بطاقة نتائج المرحلة التأسيسية',  cat: 'honor' },
  { id: 'royal_laurel',         name: '👑 إكليل تفوّق الاختبارات',         cat: 'honor' },
  { id: 'cert_andalus_gold',    name: '🏛️ شهادة امتياز الاختبار المذهّبة', cat: 'honor' },
  { id: 'cert_damascus_silk',   name: '📜 شهادة نتائج الاختبار الكلاسيكية',cat: 'honor' },
  { id: 'cert_oxford_crest',    name: '🎓 شهادة التفوّق الأكاديمي',        cat: 'honor' },
  { id: 'cert_emerald_diploma', name: '💎 شهادة التميّز الأفقية A4',       cat: 'honor' },
  { id: 'harvard_diploma',      name: '📜 دبلوم تفوّق الاختبار',           cat: 'honor' },
  { id: 'harvard_a4_landscape', name: '🏆 شهادة الاختبار الأفقية A4',      cat: 'honor' },
  { id: 'crystal_slab',         name: '💎 بطاقة النتيجة الزجاجية',         cat: 'honor' },
  { id: 'minimal_nordic',       name: '🌿 بطاقة النتيجة العصرية',          cat: 'honor' },

  { id: 'skill_badge',          name: '🎀 وسام نتيجة الاختبار',            cat: 'badges' },
  { id: 'neon_champion',        name: '⚡ وسام الإتقان الرقمي',            cat: 'badges' },
  { id: 'titanium_medallion',   name: '🚀 وسام قفزة النتائج',              cat: 'badges' },
  { id: 'podium_honor',         name: '🥇 منصة أوائل الاختبار 3D',         cat: 'badges' }
];

export const appState = {
  settings: { ...DEFAULTS } as Settings,
  exams: [] as ExamRecord[],
  results: [] as StudentResult[],
  rosters: [] as Roster[],
  qBank: [] as Question[],
  attendance: [] as AttendanceRecord[],
  levelOverrides: {} as Record<string, LevelId>,
  studentProfiles: {} as Record<string, StudentProfileMeta>,
  waDispatched: {} as Record<string, string>,
  discoveredModels: [] as Array<{ id: string; label: string }>,
  offlineQueue: [] as Array<{ id: string; payload: Record<string, unknown>; createdAt: number; attempts?: number }>,
  runtimeErrors: [] as string[],
  judgeDemoActive: false,
  realSnapshot: null as null | { exams: ExamRecord[]; results: StudentResult[] },
  editingExamId: null as string | null,
  editingRosterId: null as string | null,
  examStep: 1,
  examsView: 'create' as 'create' | 'bank' | 'qbank',
  resultsView: 'papers' as 'papers' | 'classes' | 'analytics' | 'lms',
  classMode: 'levels' as 'levels' | 'unified',
  settingsView: 'ai' as 'ai' | 'exams' | 'studio' | 'rosters' | 'look',
  isMultiLevel: true,
  activeLevel: 'L1' as LevelId,
  draftQuestions: [] as Question[],
  draftLevels: { L1: [] as Question[], L2: [] as Question[], L3: [] as Question[] },
  examFiles: [] as UploadedFile[],
  lastWeakQuestions: [] as Array<{ text: string; pct: number }>,
  lastAbsentList: [] as string[],
  lastAbsentExamTitle: '',
  qrExamObj: null as ExamRecord | null,
  radarTimer: null as number | null,
  radarExamId: '',
  // Studio 3.0 state
  studioArea: 'create' as 'create' | 'gallery',
  studioStep: 1,
  studioOutMode: 'single' as 'single' | 'carousel',
  studioArch: 'swiss_editorial' as PosterArchId,
  studioElements: {
    showHeader: true,
    showStatBox: true,
    showTakeaway: true,
    showSignature: true
  },
  studioDrawer: '' as '' | 'edit' | 'style' | 'director',
  studioFiles: [] as UploadedFile[],
  studioDetectedLessons: [] as DetectedLessonItem[],
  studioFocusPrompt: '',
  studioSlides: [] as PosterSlide[],
  studioSlideIdx: 0,
  studioBgImg: null as HTMLImageElement | null,
  studioBgDataUrl: '',
  extractedPalette: null as null | { primary: string; accent: string; bgDark: string; glow?: string; cardTint?: string; contrastText?: string },
  studioSafeGuides: false,
  studioLockedSeed: null as number | null,
  studioArtMode: 'abstract' as 'abstract' | 'story_modest' | 'mural_3d' | 'quote_editorial',
  studioRemixLockBg: false,
  studioRemixLockFont: false,
  studioPreviewUrl: '',
  studioUndoStack: [] as string[],
  studioRedoStack: [] as string[],
  savedProjects: [] as StudioProject[],
  // Award 3.0 state
  awardMode: 'single' as 'single' | 'group' | 'journey',
  awardArch: 'crystal_slab' as AwardArchId,
  awardTarget: null as unknown,
  awardPage: 0,
  awardDataUrl: '',
  awardCaption: '',
  awardFileName: 'tawhid_award.png',
  awardBgImg: null as HTMLImageElement | null,
  awardBgDataUrl: '',
  awardHideScore: false,
  awardDesignId: 'aw_001',
  awardPaletteId: 'emerald_andalus',
  awardMascotId: 'auto' as string,
  awardAiMascotDataUrl: '',
  awardFullArtDataUrl: '',
  awardArtStyleId: 'aw_pixar_hero',
  awardFont: 'Cairo',
  awardFontScale: 1,
  awardSignMode: 'school' as 'school' | 'fb_gold' | 'cam_gold' | 'none',
  awardVisibility: {
    showMeter: true,
    showStars: true,
    showMascot: true,
    showDelta: true,
    showCorrectWrong: true,
    showQr: true
  },
  awardSkillBadge: 'نجم التحسّن والتفوّق',
  customBrandPrimary: '',
  customBrandAccent: '',
  studioImmersive: false,
  // Cached images
  cachedLogoImg: null as HTMLImageElement | null,
  cachedSigImg: null as HTMLImageElement | null
};

export const $ = <T extends HTMLElement = HTMLElement>(id: string): T | null =>
  document.getElementById(id) as T | null;

export const esc = (v: unknown): string =>
  String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function normAr(t: unknown): string {
  return String(t || '')
    .trim()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function debounce<T extends (...args: unknown[]) => void>(fn: T, ms: number): T {
  let t: ReturnType<typeof setTimeout> | null = null;
  return function (this: unknown, ...args: unknown[]) {
    if (t) clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), ms);
  } as T;
}

export function saveSettingsOnly(): void { try { localStorage.setItem('tawhid_settings_v1', JSON.stringify(appState.settings)); } catch (_) {} }
export function saveExamsCache(): void   { persistCollectionAsync('exams', 'tawhid_cache_exams_v1', appState.exams); }
export function saveResultsCache(): void { persistCollectionAsync('results', 'tawhid_cache_results_v1', appState.results); }
export function saveRostersOnly(): void  { persistCollectionAsync('rosters', 'tawhid_rosters_v1', appState.rosters); }
export function saveQBankOnly(): void    { persistCollectionAsync('qBank', 'tawhid_qbank_v1', appState.qBank); }
export function saveModelsOnly(): void   { persistCollectionAsync('discoveredModels', 'tawhid_discovered_models_v2', appState.discoveredModels); }
export function saveAttendanceOnly(): void { persistCollectionAsync('attendance', 'tawhid_attendance_v1', appState.attendance); }
export function saveQueueOnly(): void    { persistCollectionAsync('offlineQueue', 'tawhid_offline_queue_v1', appState.offlineQueue); }
export function saveLevelOverridesOnly(): void { persistCollectionAsync('levelOverrides', 'tawhid_level_overrides_v1', appState.levelOverrides); }
export function saveStudentProfilesOnly(): void { persistCollectionAsync('studentProfiles', 'tawhid_student_profiles_v1', appState.studentProfiles); }
export function saveWaDispatchedOnly(): void { persistCollectionAsync('waDispatched', 'tawhid_wa_dispatched_v1', appState.waDispatched); }

export async function hydrateAllFromIDB(): Promise<void> {
  const [ex, rs, ro, qb, dm, at, oq, lo] = await Promise.all([
    loadCollectionWithMigration<ExamRecord[]>('exams', 'tawhid_cache_exams_v1', appState.exams),
    loadCollectionWithMigration<StudentResult[]>('results', 'tawhid_cache_results_v1', appState.results),
    loadCollectionWithMigration<Roster[]>('rosters', 'tawhid_rosters_v1', appState.rosters),
    loadCollectionWithMigration<Question[]>('qBank', 'tawhid_qbank_v1', appState.qBank),
    loadCollectionWithMigration<Array<{ id: string; label: string }>>('discoveredModels', 'tawhid_discovered_models_v2', appState.discoveredModels),
    loadCollectionWithMigration<AttendanceRecord[]>('attendance', 'tawhid_attendance_v1', appState.attendance),
    loadCollectionWithMigration<Array<{ id: string; payload: Record<string, unknown>; createdAt: number; attempts?: number }>>('offlineQueue', 'tawhid_offline_queue_v1', appState.offlineQueue),
    loadCollectionWithMigration<Record<string, LevelId>>('levelOverrides', 'tawhid_level_overrides_v1', appState.levelOverrides)
  ]);
  if (Array.isArray(ex)) appState.exams = ex;
  if (Array.isArray(rs)) appState.results = rs;
  if (Array.isArray(ro)) appState.rosters = ro;
  if (Array.isArray(qb)) appState.qBank = qb;
  if (Array.isArray(dm)) appState.discoveredModels = dm;
  if (Array.isArray(at)) appState.attendance = at;
  if (Array.isArray(oq)) appState.offlineQueue = oq;
  if (lo && typeof lo === 'object') appState.levelOverrides = lo;
  const [sp, wd] = await Promise.all([
    loadCollectionWithMigration<Record<string, StudentProfileMeta>>('studentProfiles', 'tawhid_student_profiles_v1', appState.studentProfiles),
    loadCollectionWithMigration<Record<string, string>>('waDispatched', 'tawhid_wa_dispatched_v1', appState.waDispatched)
  ]);
  if (sp && typeof sp === 'object') appState.studentProfiles = sp;
  if (wd && typeof wd === 'object') appState.waDispatched = wd;
}

export function loadAllLocal(): void {
  try {
    const s = JSON.parse(localStorage.getItem('tawhid_settings_v1') || 'null');
    if (s && typeof s === 'object') {
      appState.settings = { ...DEFAULTS, ...s };
      if (!THEMES.some((t) => t.id === appState.settings.theme)) appState.settings.theme = 'royal-sand-3d';
    }
    // One-time non-destructive visual upgrade for in-place APK updates from pre-3D dark themes
    if (localStorage.getItem('tawhid_3d_look_v93') !== '1') {
      appState.settings.theme = 'royal-sand-3d';
      appState.settings.ui3dCards = true;
      localStorage.setItem('tawhid_3d_look_v93', '1');
      localStorage.setItem('tawhid_settings_v1', JSON.stringify(appState.settings));
    }
    const ex = JSON.parse(localStorage.getItem('tawhid_cache_exams_v1') || '[]'); if (Array.isArray(ex)) appState.exams = ex;
    const rs = JSON.parse(localStorage.getItem('tawhid_cache_results_v1') || '[]'); if (Array.isArray(rs)) appState.results = rs;
    const ro = JSON.parse(localStorage.getItem('tawhid_rosters_v1') || '[]'); if (Array.isArray(ro)) appState.rosters = ro;
    const qb = JSON.parse(localStorage.getItem('tawhid_qbank_v1') || '[]'); if (Array.isArray(qb)) appState.qBank = qb;
    const dm = JSON.parse(localStorage.getItem('tawhid_discovered_models_v2') || '[]'); if (Array.isArray(dm)) appState.discoveredModels = dm;
    const at = JSON.parse(localStorage.getItem('tawhid_attendance_v1') || '[]'); if (Array.isArray(at)) appState.attendance = at;
    const oq = JSON.parse(localStorage.getItem('tawhid_offline_queue_v1') || '[]'); if (Array.isArray(oq)) appState.offlineQueue = oq;
  } catch (_) {}
}
