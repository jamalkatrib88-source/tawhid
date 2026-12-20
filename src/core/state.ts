import type {
  AwardArchId,
  ExamRecord,
  LevelId,
  PosterArchId,
  PosterSlide,
  Question,
  Roster,
  Settings,
  StudentResult,
  StudioProject,
  UploadedFile,
  AttendanceRecord
} from './types';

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
  imageModel: 'gemini-2.5-flash-image-preview',
  lastWorkingModel: '',
  theme: 'cobalt-2027',
  fontSize: 'md',
  appPinHash: '',
  schoolLogoDataUrl: '',
  signatureDataUrl: '',
  teacherStyleNotes: '',
  strictGroundingDefault: true,
  dualHijriDate: true,
  showQrVerifyOnCert: true
};

export const FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-4-hydrogen',
  'gemini-4-neon'
];

export const THEMES = [
  { id: 'cobalt-2027',    name: 'كوبالت نيون 2027',   dot: '#38BDF8', status: '#060B16' },
  { id: 'harvard-ivory',  name: 'عاجي هارفارد الملكي', dot: '#6B0F1A', status: '#F6F1E7' },
  { id: 'obsidian-gold',  name: 'أوبسيديان والذهب',    dot: '#F5C451', status: '#070709' },
  { id: 'daylight-pure',  name: 'النهار الصافي',       dot: '#0B1F3A', status: '#F2F5FA' },
  { id: 'emerald-slate',  name: 'الزمرد المعماري',     dot: '#34D399', status: '#041310' },
  { id: 'midnight-royal', name: 'الكحلي الملكي',       dot: '#60A5FA', status: '#090E1E' }
];

export const LEVEL_META: Array<{ id: LevelId; label: string; ageRange: string }> = [
  { id: 'L1', label: 'المستوى الأول (براعم)', ageRange: '5 – 8 سنوات' },
  { id: 'L2', label: 'المستوى الثاني (أشبال)', ageRange: '9 – 11 سنة' },
  { id: 'L3', label: 'المستوى الثالث (فرسان)', ageRange: '12 سنة فما فوق' }
];

export const POSTER_ARCHS: Array<{ id: PosterArchId; tag: string; name: string; desc: string; g: string; light: boolean }> = [
  { id: 'cobalt_2027',       tag: '20 / 27',    name: 'كوبالت نيون 2027',        desc: 'إضاءة كوبالت سينمائية + خط أفق نيون',  g: 'linear-gradient(135deg,#081530 0%,#143269 75%,#E879F9 165%)', light: false },
  { id: 'editorial_bento',   tag: 'BENTO',      name: 'مجلة Bento التحريرية',     desc: 'شبكة غير متناظرة + بطاقة محورية',       g: 'linear-gradient(135deg,#0A1326 0%,#1B3464 75%,#F5C451 165%)', light: false },
  { id: 'mindmap_radial',    tag: 'MINDMAP',    name: 'خريطة ذهنية شعاعية',       desc: 'عقدة مركزية متصلة بجميع الفروع',        g: 'linear-gradient(135deg,#0C1834 0%,#1E3A8A 75%,#38BDF8 165%)', light: false },
  { id: 'comparison_pro',    tag: 'COMPARE',    name: 'مقارنة وجدول ثنائي',       desc: 'عمودان متقابلان للموازنة والتمييز',     g: 'linear-gradient(135deg,#111827 0%,#312E81 75%,#10B981 165%)', light: false },
  { id: 'pyramid_hierarchy', tag: 'PYRAMID',    name: 'الهرم التدريجي المعماري',  desc: 'تدرّج مفاهيمي من القاعدة للقمة',        g: 'linear-gradient(135deg,#18122B 0%,#393053 75%,#F5C451 165%)', light: false },
  { id: 'prism_pillars',     tag: '3D PRISM',   name: 'المنشور الضوئي 3D',        desc: 'أعمدة ضوئية متوهجة للمفاهيم الكبرى',    g: 'linear-gradient(135deg,#060E1F 0%,#0E4E6E 75%,#38BDF8 165%)', light: false },
  { id: 'harvard_folio',     tag: 'ACADEMIC',   name: 'المرجع العاجي الأكاديمي',  desc: 'ورق عاجي دافئ + قرمزي وذهب',            g: 'linear-gradient(135deg,#FBF6EC 0%,#EFE3CE 75%,#6B0F1A 165%)', light: true },
  { id: 'timeline_arc',      tag: 'TIMELINE',   name: 'المسار الزمني المعماري',   desc: 'محطات مرقّمة متصلة بسلسلة ضوئية',       g: 'linear-gradient(135deg,#0B1424 0%,#1E293B 75%,#10B981 165%)', light: false }
];

export const AWARD_ARCHS: Array<{ id: AwardArchId; name: string }> = [
  { id: 'crystal_slab',         name: 'لوح الكريستال 2027' },
  { id: 'harvard_diploma',      name: 'دبلوم هارفارد العاجي' },
  { id: 'harvard_a4_landscape', name: 'شهادة طباعة A4 أفقية' },
  { id: 'titanium_medallion',   name: 'وسام التيتانيوم المثمّن' },
  { id: 'sprout_garden',        name: 'حديقة البراعم' },
  { id: 'podium_honor',         name: 'منصة الشرف 3D' }
];

export const appState = {
  settings: { ...DEFAULTS } as Settings,
  exams: [] as ExamRecord[],
  results: [] as StudentResult[],
  rosters: [] as Roster[],
  qBank: [] as Question[],
  attendance: [] as AttendanceRecord[],
  levelOverrides: {} as Record<string, LevelId>,
  discoveredModels: [] as Array<{ id: string; label: string }>,
  offlineQueue: [] as Array<{ id: string; payload: Record<string, unknown>; createdAt: number }>,
  runtimeErrors: [] as string[],
  judgeDemoActive: false,
  realSnapshot: null as null | { exams: ExamRecord[]; results: StudentResult[] },
  editingExamId: null as string | null,
  editingRosterId: null as string | null,
  examStep: 1,
  examsView: 'create' as 'create' | 'bank' | 'qbank',
  resultsView: 'papers' as 'papers' | 'classes' | 'analytics' | 'lms',
  classMode: 'levels' as 'levels' | 'unified',
  settingsView: 'ai' as 'ai' | 'rosters' | 'look',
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
  studioArch: 'cobalt_2027' as PosterArchId,
  studioDrawer: '' as '' | 'edit' | 'style' | 'director',
  studioFiles: [] as UploadedFile[],
  studioSlides: [] as PosterSlide[],
  studioSlideIdx: 0,
  studioBgImg: null as HTMLImageElement | null,
  studioBgDataUrl: '',
  extractedPalette: null as null | { primary: string; accent: string; bgDark: string },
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
export function saveExamsCache(): void   { try { localStorage.setItem('tawhid_cache_exams_v1', JSON.stringify(appState.exams)); } catch (_) {} }
export function saveResultsCache(): void { try { localStorage.setItem('tawhid_cache_results_v1', JSON.stringify(appState.results)); } catch (_) {} }
export function saveRostersOnly(): void  { try { localStorage.setItem('tawhid_rosters_v1', JSON.stringify(appState.rosters)); } catch (_) {} }
export function saveQBankOnly(): void    { try { localStorage.setItem('tawhid_qbank_v1', JSON.stringify(appState.qBank)); } catch (_) {} }
export function saveModelsOnly(): void   { try { localStorage.setItem('tawhid_discovered_models_v2', JSON.stringify(appState.discoveredModels)); } catch (_) {} }
export function saveAttendanceOnly(): void { try { localStorage.setItem('tawhid_attendance_v1', JSON.stringify(appState.attendance)); } catch (_) {} }
export function saveQueueOnly(): void    { try { localStorage.setItem('tawhid_offline_queue_v1', JSON.stringify(appState.offlineQueue)); } catch (_) {} }

export function loadAllLocal(): void {
  try {
    const s = JSON.parse(localStorage.getItem('tawhid_settings_v1') || 'null');
    if (s && typeof s === 'object') {
      appState.settings = { ...DEFAULTS, ...s };
      if (!THEMES.some((t) => t.id === appState.settings.theme)) appState.settings.theme = 'cobalt-2027';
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
