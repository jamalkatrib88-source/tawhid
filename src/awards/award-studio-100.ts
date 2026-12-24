import { callGeminiSmart, generateImageWithGemini } from '../ai/gemini-engine';
import { CARD_PALETTES_100, getCardPaletteById, type CardPalette100 } from '../cards/card-palettes-100';
import { idbGet, idbPut } from '../core/idb';
import { appState, DEFAULT_AWARD_THRESHOLDS, esc, getActiveLevelMeta, normAr } from '../core/state';
import type { AwardTierThresholds, ExamRecord, StudentResult } from '../core/types';

export type AwardDesignFamily =
  | 'all'
  | 'perfect'
  | 'excellence'
  | 'excellent'
  | 'very_good'
  | 'good'
  | 'good_start'
  | 'encourage'
  | 'improvement'
  | 'perseverance'
  | 'completion';

export type AwardLayoutKind =
  | 'royal_centerpiece'
  | 'editorial_split'
  | 'storybook_poster'
  | 'luxury_diploma'
  | 'hero_score_banner'
  | 'andalus_archway'
  | 'modern_bento'
  | 'growth_journey';

export type AwardFrameKind =
  | 'ornate_double'
  | 'andalus_arch'
  | 'stars_confetti'
  | 'geometric_grid'
  | 'sunburst_rays'
  | 'botanical_laurel'
  | 'cosmic_orbits'
  | 'clean_ribbon';

export type AwardMascotId =
  | 'auto'
  | 'lion'
  | 'falcon'
  | 'owl'
  | 'fox'
  | 'panda'
  | 'dolphin'
  | 'gazelle'
  | 'bunny'
  | 'turtle'
  | 'rocket'
  | 'trophy'
  | 'crown'
  | 'lantern'
  | 'sprout'
  | 'star';

export interface AwardDesign100 {
  id: string;
  name: string;
  family: Exclude<AwardDesignFamily, 'all'>;
  icon: string;
  layout: AwardLayoutKind;
  frame: AwardFrameKind;
  defaultMascot: Exclude<AwardMascotId, 'auto'>;
  defaultPalette: string;
}

export interface ScoreTierVisual {
  category: Exclude<AwardDesignFamily, 'all'>;
  tier: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  labelAr: string;
  badgeText: string;
  starsFilled: number;
  meterColor: string;
  meterGlow: string;
  autoMascot: Exclude<AwardMascotId, 'auto'>;
  aiScenePrompt: string;
}

export interface ExamCardContext {
  studentName: string;
  studentId: string;
  examId: string;
  examTitle: string;
  subject: string;
  grade: string;
  levelId: string;
  score: number;
  totalPoints: number;
  percentage: number;
  correctCount: number | null;
  wrongCount: number | null;
  examDate: string;
  previousResult: {
    examTitle: string;
    score: number;
    totalPoints: number;
    percentage: number;
    submittedAt: string;
  } | null;
  deltaPct: number | null;
  comparable: boolean;
  comparisonNote: string;
  tier: ScoreTierVisual;
  recommendedCategory: Exclude<AwardDesignFamily, 'all'>;
}

export interface StudentAchievementEntry {
  id: string;
  submissionId: string;
  studentName: string;
  examId: string;
  examTitle: string;
  subject: string;
  grade: string;
  score: number;
  totalPoints: number;
  percentage: number;
  deltaPct: number | null;
  category: Exclude<AwardDesignFamily, 'all'>;
  designId: string;
  paletteId: string;
  mascotId: string;
  phrase: string;
  approvedByTeacher: boolean;
  savedAtIso: string;
}

const ACHIEVEMENT_LOG_IDB_KEY = 'student_award_history_v1';

// ==================== EXACT 10 EXAM-RESULT CATEGORIES (ZERO NON-EXAM CATEGORIES!) ====================
export const AWARD_DESIGN_FAMILIES: Array<{ id: AwardDesignFamily; name: string; icon: string }> = [
  { id: 'all',          name: 'الكل (100)',               icon: '✨' },
  { id: 'perfect',      name: 'العلامة الكاملة (100%)',   icon: '💯' },
  { id: 'excellence',   name: 'التفوق والتميز (90–99%)',  icon: '🌟' },
  { id: 'excellent',    name: 'الأداء الممتاز (80–89%)',  icon: '🏅' },
  { id: 'very_good',    name: 'جيد جداً (70–79%)',        icon: '📈' },
  { id: 'good',         name: 'الأداء الجيد (60–69%)',    icon: '✅' },
  { id: 'good_start',   name: 'بداية النجاح (50–59%)',    icon: '🌱' },
  { id: 'encourage',    name: 'التشجيع والتحفيز (<50%)',  icon: '💪' },
  { id: 'improvement',  name: 'التحسن عن السابق',         icon: '🚀' },
  { id: 'perseverance', name: 'المثابرة والعودة أقوى',    icon: '🔄' },
  { id: 'completion',   name: 'إكمال الاختبار',           icon: '🎯' }
];

// ==================== EXAM-RESULTS-ONLY MOTIVATIONAL PHRASE LIBRARY ====================
export const EXAM_PHRASE_LIBRARY: Record<Exclude<AwardDesignFamily, 'all'>, string[]> = {
  perfect: [
    'علامة كاملة! أنت نجم متألق!',
    'إنجاز مذهل، تستحق الفخر!',
    'أبدعت وأثبت أنك قادر على التميز!'
  ],
  excellence: [
    'تفوق رائع، استمر في الإبداع!',
    'أنت قريب جداً من القمة!',
    'نتيجة تستحق التصفيق!'
  ],
  excellent: [
    'أداء ممتاز، واصل تقدمك!',
    'أنت تتقدم بخطوات رائعة!',
    'عمل مميز، أحسنت!'
  ],
  very_good: [
    'أحسنت، أنت تسير في الاتجاه الصحيح!',
    'لديك إمكانيات رائعة!',
    'واصل التدريب وستصل إلى الأفضل!'
  ],
  good: [
    'نتيجة جيدة، تستطيع تحقيق المزيد!',
    'كل اختبار فرصة جديدة للتقدم!',
    'استمر، فأنت قادر على التحسن!'
  ],
  good_start: [
    'بداية موفقة، والقادم أجمل!',
    'لا تتوقف، فكل محاولة تعلم جديد!',
    'ثق بنفسك، أنت تستطيع التقدم!'
  ],
  encourage: [
    'لا بأس، التعلم رحلة من المحاولات!',
    'كل خطأ يساعدك على التعلم!',
    'حاول مرة أخرى، نحن نؤمن بقدرتك!',
    'اليوم نتعلم، وغداً نتقدم!'
  ],
  improvement: [
    'رائع! لقد تحسنت عن المرة السابقة!',
    'تقدمك يستحق الاحتفال!',
    'أنت تثبت أن الاجتهاد يصنع الفرق!'
  ],
  perseverance: [
    'لا تتوقف، المراجعة الهادئة تصنع عودة أقوى في الاختبار القادم!',
    'نؤمن بقدرتك على استعادة تقدمك وتحقيق نتيجة أفضل!',
    'كل اختبار خطوة للتعلم؛ واصل المثابرة وستبلغ هدفك!'
  ],
  completion: [
    'أحسنت إتمام الاختبار بتركيز والتزام، إلى الأمام دائماً!',
    'خطوة منجزة في رحلتك العلمية، واصل التقدم بثقة!',
    'إكمال الاختبار خطوة مهمة لقياس تعلمك وتطوير مهاراتك!'
  ]
};

export const AWARD_MASCOTS_16: Array<{ id: AwardMascotId; name: string; emoji: string; aiSubject: string }> = [
  { id: 'auto',    name: 'تلقائي حسب النتيجة', emoji: '✨', aiSubject: 'cute joyful Pixar 3D cartoon animal scholar celebrating an exam achievement' },
  { id: 'lion',    name: 'أسد التفوّق',        emoji: '🦁', aiSubject: 'adorable proud Pixar 3D golden lion cub wearing a tiny crown holding an exam trophy' },
  { id: 'falcon',  name: 'صقر القمّة',         emoji: '🦅', aiSubject: 'noble bright Pixar 3D cartoon falcon soaring proudly above sunlit golden clouds' },
  { id: 'owl',     name: 'بومة الحكمة',        emoji: '🦉', aiSubject: 'cute wise Pixar 3D cartoon owl wearing round scholar glasses beside an open study book' },
  { id: 'fox',     name: 'ثعلب الذكاء',        emoji: '🦊', aiSubject: 'clever cheerful Pixar 3D cartoon orange fox smiling warmly with a sparkling star' },
  { id: 'panda',   name: 'باندا المثابرة',     emoji: '🐼', aiSubject: 'cute encouraging Pixar 3D cartoon giant panda holding a glowing golden star with warm smile' },
  { id: 'dolphin', name: 'دولفين التقدّم',     emoji: '🐬', aiSubject: 'joyful Pixar 3D cartoon turquoise dolphin leaping cheerfully through sparkling droplets' },
  { id: 'gazelle', name: 'غزال السرعة',        emoji: '🦌', aiSubject: 'graceful friendly Pixar 3D cartoon Arabian gazelle standing proudly in a sunny meadow' },
  { id: 'bunny',   name: 'أرنب التشجيع',       emoji: '🐰', aiSubject: 'adorable cheerful Pixar 3D cartoon fluffy bunny holding a blooming green sprout and stars' },
  { id: 'turtle',  name: 'سلحفاة المثابرة',    emoji: '🐢', aiSubject: 'cute determined Pixar 3D cartoon little turtle smiling steadily on a sunny path' },
  { id: 'rocket',  name: 'صاروخ التحسّن',      emoji: '🚀', aiSubject: 'vibrant Pixar 3D cartoon golden space rocket launching upward into a starry sky' },
  { id: 'trophy',  name: 'كأس النتيجة',        emoji: '🏆', aiSubject: 'gleaming Pixar 3D sculpted golden championship trophy cup surrounded by warm sparkles' },
  { id: 'crown',   name: 'تاج 100%',           emoji: '👑', aiSubject: 'luxurious Pixar 3D sculpted golden crown resting on a soft velvet cushion with warm glow' },
  { id: 'lantern', name: 'قنديل العلم',        emoji: '🏮', aiSubject: 'magical glowing Pixar 3D Andalusian golden lantern radiating warm light above an open book' },
  { id: 'sprout',  name: 'نبتة التقدّم',       emoji: '🌱', aiSubject: 'radiant Pixar 3D vibrant green seedling sprouting golden leaves under warm morning sunshine' },
  { id: 'star',    name: 'نجمة الإنجاز',       emoji: '⭐', aiSubject: 'cheerful Pixar 3D glowing golden smiling star surrounded by soft colorful sparkles' }
];

export const AWARD_DESIGNS_100: AwardDesign100[] = [
  {
    "id": "aw_001",
    "name": "تاج العلامة الكاملة 100%",
    "family": "perfect",
    "icon": "💯",
    "layout": "royal_centerpiece",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "obsidian_gold"
  },
  {
    "id": "aw_002",
    "name": "قمة الإتقان الكامل",
    "family": "perfect",
    "icon": "💯",
    "layout": "hero_score_banner",
    "frame": "sunburst_rays",
    "defaultMascot": "lion",
    "defaultPalette": "emerald_andalus"
  },
  {
    "id": "aw_003",
    "name": "درع الإجابات الصحيحة 100%",
    "family": "perfect",
    "icon": "💯",
    "layout": "editorial_split",
    "frame": "ornate_double",
    "defaultMascot": "trophy",
    "defaultPalette": "p011"
  },
  {
    "id": "aw_004",
    "name": "بوستر نجم العلامة الكاملة",
    "family": "perfect",
    "icon": "💯",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "star",
    "defaultPalette": "p016"
  },
  {
    "id": "aw_005",
    "name": "لوحة Bento للإنجاز الاستثنائي",
    "family": "perfect",
    "icon": "💯",
    "layout": "modern_bento",
    "frame": "geometric_grid",
    "defaultMascot": "falcon",
    "defaultPalette": "cobalt_apple"
  },
  {
    "id": "aw_006",
    "name": "شهادة العلامة الكاملة الرسمية",
    "family": "perfect",
    "icon": "💯",
    "layout": "luxury_diploma",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "royal_sand_c"
  },
  {
    "id": "aw_007",
    "name": "إكليل القمة الكاملة",
    "family": "perfect",
    "icon": "💯",
    "layout": "andalus_archway",
    "frame": "andalus_arch",
    "defaultMascot": "trophy",
    "defaultPalette": "p014"
  },
  {
    "id": "aw_008",
    "name": "صاروخ العلامة الكاملة",
    "family": "perfect",
    "icon": "💯",
    "layout": "hero_score_banner",
    "frame": "cosmic_orbits",
    "defaultMascot": "rocket",
    "defaultPalette": "royal_night"
  },
  {
    "id": "aw_009",
    "name": "مسار الكمال العلمي",
    "family": "perfect",
    "icon": "💯",
    "layout": "growth_journey",
    "frame": "sunburst_rays",
    "defaultMascot": "lion",
    "defaultPalette": "crimson_gold"
  },
  {
    "id": "aw_010",
    "name": "ميدالية الإنجاز الاستثنائي",
    "family": "perfect",
    "icon": "💯",
    "layout": "royal_centerpiece",
    "frame": "botanical_laurel",
    "defaultMascot": "trophy",
    "defaultPalette": "p021"
  },
  {
    "id": "aw_011",
    "name": "قريب جداً من القمة",
    "family": "excellence",
    "icon": "🌟",
    "layout": "hero_score_banner",
    "frame": "sunburst_rays",
    "defaultMascot": "falcon",
    "defaultPalette": "p031"
  },
  {
    "id": "aw_012",
    "name": "لوحة التفوق المتميز",
    "family": "excellence",
    "icon": "🌟",
    "layout": "editorial_split",
    "frame": "clean_ribbon",
    "defaultMascot": "lion",
    "defaultPalette": "p012"
  },
  {
    "id": "aw_013",
    "name": "نجم التفوق الأكاديمي",
    "family": "excellence",
    "icon": "🌟",
    "layout": "royal_centerpiece",
    "frame": "ornate_double",
    "defaultMascot": "star",
    "defaultPalette": "p018"
  },
  {
    "id": "aw_014",
    "name": "بوستر التميز في الاختبار",
    "family": "excellence",
    "icon": "🌟",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "owl",
    "defaultPalette": "p061"
  },
  {
    "id": "aw_015",
    "name": "بطاقة Bento للتفوق 90%+",
    "family": "excellence",
    "icon": "🌟",
    "layout": "modern_bento",
    "frame": "geometric_grid",
    "defaultMascot": "trophy",
    "defaultPalette": "swiss_ivory"
  },
  {
    "id": "aw_016",
    "name": "دبلوم التفوق المتميز",
    "family": "excellence",
    "icon": "🌟",
    "layout": "luxury_diploma",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "p052"
  },
  {
    "id": "aw_017",
    "name": "قوس التفوق والامتياز",
    "family": "excellence",
    "icon": "🌟",
    "layout": "andalus_archway",
    "frame": "andalus_arch",
    "defaultMascot": "falcon",
    "defaultPalette": "p022"
  },
  {
    "id": "aw_018",
    "name": "مدار المتفوقين",
    "family": "excellence",
    "icon": "🌟",
    "layout": "hero_score_banner",
    "frame": "cosmic_orbits",
    "defaultMascot": "rocket",
    "defaultPalette": "p034"
  },
  {
    "id": "aw_019",
    "name": "سلّم التميز العالي",
    "family": "excellence",
    "icon": "🌟",
    "layout": "growth_journey",
    "frame": "botanical_laurel",
    "defaultMascot": "gazelle",
    "defaultPalette": "p025"
  },
  {
    "id": "aw_020",
    "name": "وسام التفوق المشرّف",
    "family": "excellence",
    "icon": "🌟",
    "layout": "editorial_split",
    "frame": "sunburst_rays",
    "defaultMascot": "crown",
    "defaultPalette": "p042"
  },
  {
    "id": "aw_021",
    "name": "بطاقة الأداء الممتاز",
    "family": "excellent",
    "icon": "🏅",
    "layout": "hero_score_banner",
    "frame": "clean_ribbon",
    "defaultMascot": "falcon",
    "defaultPalette": "p032"
  },
  {
    "id": "aw_022",
    "name": "خطوات ممتازة نحو القمة",
    "family": "excellent",
    "icon": "🏅",
    "layout": "editorial_split",
    "frame": "geometric_grid",
    "defaultMascot": "fox",
    "defaultPalette": "p041"
  },
  {
    "id": "aw_023",
    "name": "وسام الأداء المتقن",
    "family": "excellent",
    "icon": "🏅",
    "layout": "royal_centerpiece",
    "frame": "ornate_double",
    "defaultMascot": "owl",
    "defaultPalette": "p033"
  },
  {
    "id": "aw_024",
    "name": "نجم الاختبار الممتاز",
    "family": "excellent",
    "icon": "🏅",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "dolphin",
    "defaultPalette": "p083"
  },
  {
    "id": "aw_025",
    "name": "شبكة الأداء الممتاز Bento",
    "family": "excellent",
    "icon": "🏅",
    "layout": "modern_bento",
    "frame": "clean_ribbon",
    "defaultMascot": "star",
    "defaultPalette": "p024"
  },
  {
    "id": "aw_026",
    "name": "شهادة الأداء الممتاز",
    "family": "excellent",
    "icon": "🏅",
    "layout": "luxury_diploma",
    "frame": "botanical_laurel",
    "defaultMascot": "trophy",
    "defaultPalette": "p017"
  },
  {
    "id": "aw_027",
    "name": "إطار الإجادة الممتازة",
    "family": "excellent",
    "icon": "🏅",
    "layout": "andalus_archway",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p027"
  },
  {
    "id": "aw_028",
    "name": "انطلاقة الأداء الممتاز",
    "family": "excellent",
    "icon": "🏅",
    "layout": "hero_score_banner",
    "frame": "cosmic_orbits",
    "defaultMascot": "rocket",
    "defaultPalette": "p038"
  },
  {
    "id": "aw_029",
    "name": "مسار الإتقان الممتاز",
    "family": "excellent",
    "icon": "🏅",
    "layout": "growth_journey",
    "frame": "botanical_laurel",
    "defaultMascot": "gazelle",
    "defaultPalette": "p028"
  },
  {
    "id": "aw_030",
    "name": "لوحة الإنجاز الممتاز",
    "family": "excellent",
    "icon": "🏅",
    "layout": "editorial_split",
    "frame": "sunburst_rays",
    "defaultMascot": "fox",
    "defaultPalette": "p046"
  },
  {
    "id": "aw_031",
    "name": "في الاتجاه الصحيح",
    "family": "very_good",
    "icon": "📈",
    "layout": "editorial_split",
    "frame": "clean_ribbon",
    "defaultMascot": "fox",
    "defaultPalette": "p036"
  },
  {
    "id": "aw_032",
    "name": "بطاقة الأداء الجيد جداً",
    "family": "very_good",
    "icon": "📈",
    "layout": "modern_bento",
    "frame": "geometric_grid",
    "defaultMascot": "dolphin",
    "defaultPalette": "p035"
  },
  {
    "id": "aw_033",
    "name": "إمكانيات واعدة في الاختبار",
    "family": "very_good",
    "icon": "📈",
    "layout": "hero_score_banner",
    "frame": "sunburst_rays",
    "defaultMascot": "gazelle",
    "defaultPalette": "p043"
  },
  {
    "id": "aw_034",
    "name": "بوستر التقدم الجيد جداً",
    "family": "very_good",
    "icon": "📈",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "panda",
    "defaultPalette": "p082"
  },
  {
    "id": "aw_035",
    "name": "ميدالية الإنجاز الجيد جداً",
    "family": "very_good",
    "icon": "📈",
    "layout": "royal_centerpiece",
    "frame": "botanical_laurel",
    "defaultMascot": "star",
    "defaultPalette": "p026"
  },
  {
    "id": "aw_036",
    "name": "شهادة النتيجة الجيدة جداً",
    "family": "very_good",
    "icon": "📈",
    "layout": "luxury_diploma",
    "frame": "clean_ribbon",
    "defaultMascot": "owl",
    "defaultPalette": "p072"
  },
  {
    "id": "aw_037",
    "name": "منصة الجيد جداً الصاعدة",
    "family": "very_good",
    "icon": "📈",
    "layout": "growth_journey",
    "frame": "botanical_laurel",
    "defaultMascot": "rocket",
    "defaultPalette": "p037"
  },
  {
    "id": "aw_038",
    "name": "نافذة التطور العلمي",
    "family": "very_good",
    "icon": "📈",
    "layout": "andalus_archway",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p030"
  },
  {
    "id": "aw_039",
    "name": "تحدي الوصول للامتياز",
    "family": "very_good",
    "icon": "📈",
    "layout": "modern_bento",
    "frame": "cosmic_orbits",
    "defaultMascot": "falcon",
    "defaultPalette": "p064"
  },
  {
    "id": "aw_040",
    "name": "خطوة واثقة للأفضل",
    "family": "very_good",
    "icon": "📈",
    "layout": "editorial_split",
    "frame": "botanical_laurel",
    "defaultMascot": "dolphin",
    "defaultPalette": "p040"
  },
  {
    "id": "aw_041",
    "name": "نتيجة جيدة وطموح أكبر",
    "family": "good",
    "icon": "✅",
    "layout": "editorial_split",
    "frame": "clean_ribbon",
    "defaultMascot": "panda",
    "defaultPalette": "p023"
  },
  {
    "id": "aw_042",
    "name": "فرصة جديدة للتقدم",
    "family": "good",
    "icon": "✅",
    "layout": "growth_journey",
    "frame": "botanical_laurel",
    "defaultMascot": "sprout",
    "defaultPalette": "p029"
  },
  {
    "id": "aw_043",
    "name": "بطاقة الأداء الجيد",
    "family": "good",
    "icon": "✅",
    "layout": "modern_bento",
    "frame": "geometric_grid",
    "defaultMascot": "turtle",
    "defaultPalette": "p073"
  },
  {
    "id": "aw_044",
    "name": "بوستر الخطوة الجيدة",
    "family": "good",
    "icon": "✅",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "bunny",
    "defaultPalette": "p087"
  },
  {
    "id": "aw_045",
    "name": "إشراقة النجاح الجيد",
    "family": "good",
    "icon": "✅",
    "layout": "hero_score_banner",
    "frame": "sunburst_rays",
    "defaultMascot": "fox",
    "defaultPalette": "p047"
  },
  {
    "id": "aw_046",
    "name": "وسام الاجتياز الجيد",
    "family": "good",
    "icon": "✅",
    "layout": "royal_centerpiece",
    "frame": "botanical_laurel",
    "defaultMascot": "star",
    "defaultPalette": "p048"
  },
  {
    "id": "aw_047",
    "name": "شهادة النتيجة الجيدة",
    "family": "good",
    "icon": "✅",
    "layout": "luxury_diploma",
    "frame": "clean_ribbon",
    "defaultMascot": "owl",
    "defaultPalette": "p076"
  },
  {
    "id": "aw_048",
    "name": "بوابة الصعود القادم",
    "family": "good",
    "icon": "✅",
    "layout": "andalus_archway",
    "frame": "andalus_arch",
    "defaultMascot": "sprout",
    "defaultPalette": "p050"
  },
  {
    "id": "aw_049",
    "name": "لوحة القدرة على التحسن",
    "family": "good",
    "icon": "✅",
    "layout": "editorial_split",
    "frame": "geometric_grid",
    "defaultMascot": "gazelle",
    "defaultPalette": "p039"
  },
  {
    "id": "aw_050",
    "name": "خطوات ثابتة للأمام",
    "family": "good",
    "icon": "✅",
    "layout": "growth_journey",
    "frame": "clean_ribbon",
    "defaultMascot": "panda",
    "defaultPalette": "p077"
  },
  {
    "id": "aw_051",
    "name": "بداية موفقة والقادم أجمل",
    "family": "good_start",
    "icon": "🌱",
    "layout": "growth_journey",
    "frame": "botanical_laurel",
    "defaultMascot": "sprout",
    "defaultPalette": "p024"
  },
  {
    "id": "aw_052",
    "name": "بذرة النجاح في الاختبار",
    "family": "good_start",
    "icon": "🌱",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "bunny",
    "defaultPalette": "p081"
  },
  {
    "id": "aw_053",
    "name": "كل محاولة تعلم جديد",
    "family": "good_start",
    "icon": "🌱",
    "layout": "editorial_split",
    "frame": "clean_ribbon",
    "defaultMascot": "turtle",
    "defaultPalette": "p029"
  },
  {
    "id": "aw_054",
    "name": "ثق بنفسك وقدرتك",
    "family": "good_start",
    "icon": "🌱",
    "layout": "hero_score_banner",
    "frame": "sunburst_rays",
    "defaultMascot": "panda",
    "defaultPalette": "p044"
  },
  {
    "id": "aw_055",
    "name": "بطاقة الانطلاقة الموفقة",
    "family": "good_start",
    "icon": "🌱",
    "layout": "modern_bento",
    "frame": "geometric_grid",
    "defaultMascot": "sprout",
    "defaultPalette": "p045"
  },
  {
    "id": "aw_056",
    "name": "وسام البداية الواعدة",
    "family": "good_start",
    "icon": "🌱",
    "layout": "royal_centerpiece",
    "frame": "botanical_laurel",
    "defaultMascot": "star",
    "defaultPalette": "p084"
  },
  {
    "id": "aw_057",
    "name": "خطوة أولى نحو الإتقان",
    "family": "good_start",
    "icon": "🌱",
    "layout": "growth_journey",
    "frame": "clean_ribbon",
    "defaultMascot": "fox",
    "defaultPalette": "p049"
  },
  {
    "id": "aw_058",
    "name": "شهادة اجتياز البداية",
    "family": "good_start",
    "icon": "🌱",
    "layout": "luxury_diploma",
    "frame": "botanical_laurel",
    "defaultMascot": "lantern",
    "defaultPalette": "p078"
  },
  {
    "id": "aw_059",
    "name": "محطة البداية المشرقة",
    "family": "good_start",
    "icon": "🌱",
    "layout": "storybook_poster",
    "frame": "botanical_laurel",
    "defaultMascot": "dolphin",
    "defaultPalette": "p088"
  },
  {
    "id": "aw_060",
    "name": "طريق التقدم المفتوح",
    "family": "good_start",
    "icon": "🌱",
    "layout": "editorial_split",
    "frame": "sunburst_rays",
    "defaultMascot": "bunny",
    "defaultPalette": "p090"
  },
  {
    "id": "aw_061",
    "name": "التعلم رحلة من المحاولات",
    "family": "encourage",
    "icon": "💪",
    "layout": "growth_journey",
    "frame": "botanical_laurel",
    "defaultMascot": "sprout",
    "defaultPalette": "p025"
  },
  {
    "id": "aw_062",
    "name": "كل خطأ درس جديد",
    "family": "encourage",
    "icon": "💪",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "bunny",
    "defaultPalette": "p085"
  },
  {
    "id": "aw_063",
    "name": "نؤمن بقدرتك على التقدم",
    "family": "encourage",
    "icon": "💪",
    "layout": "hero_score_banner",
    "frame": "sunburst_rays",
    "defaultMascot": "panda",
    "defaultPalette": "p041"
  },
  {
    "id": "aw_064",
    "name": "اليوم نتعلم وغداً نتقدم",
    "family": "encourage",
    "icon": "💪",
    "layout": "editorial_split",
    "frame": "botanical_laurel",
    "defaultMascot": "turtle",
    "defaultPalette": "p026"
  },
  {
    "id": "aw_065",
    "name": "بطاقة المحاولة الشجاعة",
    "family": "encourage",
    "icon": "💪",
    "layout": "modern_bento",
    "frame": "clean_ribbon",
    "defaultMascot": "sprout",
    "defaultPalette": "p050"
  },
  {
    "id": "aw_066",
    "name": "إشراقة أمل واستمرار",
    "family": "encourage",
    "icon": "💪",
    "layout": "royal_centerpiece",
    "frame": "sunburst_rays",
    "defaultMascot": "star",
    "defaultPalette": "kids_sunshine"
  },
  {
    "id": "aw_067",
    "name": "خطوتك القادمة أقوى",
    "family": "encourage",
    "icon": "💪",
    "layout": "growth_journey",
    "frame": "stars_confetti",
    "defaultMascot": "fox",
    "defaultPalette": "p086"
  },
  {
    "id": "aw_068",
    "name": "دعم وتشجيع للمحاولة",
    "family": "encourage",
    "icon": "💪",
    "layout": "storybook_poster",
    "frame": "botanical_laurel",
    "defaultMascot": "panda",
    "defaultPalette": "p056"
  },
  {
    "id": "aw_069",
    "name": "طاقة جديدة للاختبار القادم",
    "family": "encourage",
    "icon": "💪",
    "layout": "editorial_split",
    "frame": "clean_ribbon",
    "defaultMascot": "rocket",
    "defaultPalette": "p089"
  },
  {
    "id": "aw_070",
    "name": "بداية التعلّم الحقيقي",
    "family": "encourage",
    "icon": "💪",
    "layout": "modern_bento",
    "frame": "botanical_laurel",
    "defaultMascot": "bunny",
    "defaultPalette": "p071"
  },
  {
    "id": "aw_071",
    "name": "قفزة رائعة في النتيجة!",
    "family": "improvement",
    "icon": "🚀",
    "layout": "growth_journey",
    "frame": "sunburst_rays",
    "defaultMascot": "rocket",
    "defaultPalette": "p021"
  },
  {
    "id": "aw_072",
    "name": "تقدمك يستحق الاحتفال",
    "family": "improvement",
    "icon": "🚀",
    "layout": "hero_score_banner",
    "frame": "stars_confetti",
    "defaultMascot": "falcon",
    "defaultPalette": "p031"
  },
  {
    "id": "aw_073",
    "name": "الاجتهاد يصنع الفرق",
    "family": "improvement",
    "icon": "🚀",
    "layout": "editorial_split",
    "frame": "clean_ribbon",
    "defaultMascot": "lion",
    "defaultPalette": "p016"
  },
  {
    "id": "aw_074",
    "name": "صعود ملموس عن الاختبار السابق",
    "family": "improvement",
    "icon": "🚀",
    "layout": "modern_bento",
    "frame": "geometric_grid",
    "defaultMascot": "rocket",
    "defaultPalette": "cobalt_apple"
  },
  {
    "id": "aw_075",
    "name": "بوستر بطل التحسن",
    "family": "improvement",
    "icon": "🚀",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "fox",
    "defaultPalette": "p082"
  },
  {
    "id": "aw_076",
    "name": "وسام القفزة التعليمية",
    "family": "improvement",
    "icon": "🚀",
    "layout": "royal_centerpiece",
    "frame": "sunburst_rays",
    "defaultMascot": "trophy",
    "defaultPalette": "p011"
  },
  {
    "id": "aw_077",
    "name": "دبلوم التحسن المستمر",
    "family": "improvement",
    "icon": "🚀",
    "layout": "luxury_diploma",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "p012"
  },
  {
    "id": "aw_078",
    "name": "مسار التطور الصاعد",
    "family": "improvement",
    "icon": "🚀",
    "layout": "growth_journey",
    "frame": "cosmic_orbits",
    "defaultMascot": "rocket",
    "defaultPalette": "p066"
  },
  {
    "id": "aw_079",
    "name": "منحنى الصعود المشرّف",
    "family": "improvement",
    "icon": "🚀",
    "layout": "andalus_archway",
    "frame": "andalus_arch",
    "defaultMascot": "falcon",
    "defaultPalette": "emerald_andalus"
  },
  {
    "id": "aw_080",
    "name": "إنجاز التقدم الواضح",
    "family": "improvement",
    "icon": "🚀",
    "layout": "editorial_split",
    "frame": "sunburst_rays",
    "defaultMascot": "dolphin",
    "defaultPalette": "imperial_teal"
  },
  {
    "id": "aw_081",
    "name": "المثابرة سر العودة أقوى",
    "family": "perseverance",
    "icon": "🔄",
    "layout": "growth_journey",
    "frame": "botanical_laurel",
    "defaultMascot": "turtle",
    "defaultPalette": "p028"
  },
  {
    "id": "aw_082",
    "name": "كبوة عابرة وصعود مؤكد",
    "family": "perseverance",
    "icon": "🔄",
    "layout": "editorial_split",
    "frame": "clean_ribbon",
    "defaultMascot": "panda",
    "defaultPalette": "p043"
  },
  {
    "id": "aw_083",
    "name": "لا تتراجع — أنت قادر",
    "family": "perseverance",
    "icon": "🔄",
    "layout": "hero_score_banner",
    "frame": "sunburst_rays",
    "defaultMascot": "sprout",
    "defaultPalette": "p047"
  },
  {
    "id": "aw_084",
    "name": "بوستر الإصرار وعدم الاستسلام",
    "family": "perseverance",
    "icon": "🔄",
    "layout": "storybook_poster",
    "frame": "botanical_laurel",
    "defaultMascot": "bunny",
    "defaultPalette": "p084"
  },
  {
    "id": "aw_085",
    "name": "خطة المراجعة والانطلاق",
    "family": "perseverance",
    "icon": "🔄",
    "layout": "modern_bento",
    "frame": "geometric_grid",
    "defaultMascot": "owl",
    "defaultPalette": "p067"
  },
  {
    "id": "aw_086",
    "name": "وسام الصبر والثبات",
    "family": "perseverance",
    "icon": "🔄",
    "layout": "royal_centerpiece",
    "frame": "botanical_laurel",
    "defaultMascot": "turtle",
    "defaultPalette": "p023"
  },
  {
    "id": "aw_087",
    "name": "الاختبار القادم فرصتك",
    "family": "perseverance",
    "icon": "🔄",
    "layout": "growth_journey",
    "frame": "clean_ribbon",
    "defaultMascot": "fox",
    "defaultPalette": "p046"
  },
  {
    "id": "aw_088",
    "name": "بطاقة العزيمة المتجددة",
    "family": "perseverance",
    "icon": "🔄",
    "layout": "editorial_split",
    "frame": "botanical_laurel",
    "defaultMascot": "gazelle",
    "defaultPalette": "p048"
  },
  {
    "id": "aw_089",
    "name": "هدوء المراجعة وقوة العودة",
    "family": "perseverance",
    "icon": "🔄",
    "layout": "andalus_archway",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p076"
  },
  {
    "id": "aw_090",
    "name": "استمر — التقدم في انتظارك",
    "family": "perseverance",
    "icon": "🔄",
    "layout": "modern_bento",
    "frame": "sunburst_rays",
    "defaultMascot": "panda",
    "defaultPalette": "p074"
  },
  {
    "id": "aw_091",
    "name": "بطاقة إتمام الاختبار بنجاح",
    "family": "completion",
    "icon": "🎯",
    "layout": "modern_bento",
    "frame": "clean_ribbon",
    "defaultMascot": "star",
    "defaultPalette": "p032"
  },
  {
    "id": "aw_092",
    "name": "إنجاز إكمال الاختبار",
    "family": "completion",
    "icon": "🎯",
    "layout": "editorial_split",
    "frame": "geometric_grid",
    "defaultMascot": "trophy",
    "defaultPalette": "p072"
  },
  {
    "id": "aw_093",
    "name": "توثيق إنهاء الاختبار",
    "family": "completion",
    "icon": "🎯",
    "layout": "luxury_diploma",
    "frame": "ornate_double",
    "defaultMascot": "owl",
    "defaultPalette": "p080"
  },
  {
    "id": "aw_094",
    "name": "بوستر إتمام المهمة",
    "family": "completion",
    "icon": "🎯",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "rocket",
    "defaultPalette": "p083"
  },
  {
    "id": "aw_095",
    "name": "شارة إكمال الاختبار",
    "family": "completion",
    "icon": "🎯",
    "layout": "royal_centerpiece",
    "frame": "clean_ribbon",
    "defaultMascot": "star",
    "defaultPalette": "p061"
  },
  {
    "id": "aw_096",
    "name": "ملخص إنجاز الاختبار",
    "family": "completion",
    "icon": "🎯",
    "layout": "hero_score_banner",
    "frame": "geometric_grid",
    "defaultMascot": "dolphin",
    "defaultPalette": "p033"
  },
  {
    "id": "aw_097",
    "name": "محطة إتمام التقييم",
    "family": "completion",
    "icon": "🎯",
    "layout": "growth_journey",
    "frame": "clean_ribbon",
    "defaultMascot": "gazelle",
    "defaultPalette": "p037"
  },
  {
    "id": "aw_098",
    "name": "سجل إكمال الاختبار الرسمي",
    "family": "completion",
    "icon": "🎯",
    "layout": "luxury_diploma",
    "frame": "clean_ribbon",
    "defaultMascot": "crown",
    "defaultPalette": "p075"
  },
  {
    "id": "aw_099",
    "name": "درع الالتزام بإتمام الاختبار",
    "family": "completion",
    "icon": "🎯",
    "layout": "andalus_archway",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p096"
  },
  {
    "id": "aw_100",
    "name": "بطاقة حصاد الاختبار",
    "family": "completion",
    "icon": "🎯",
    "layout": "modern_bento",
    "frame": "sunburst_rays",
    "defaultMascot": "trophy",
    "defaultPalette": "royal_sand_c"
  }
];

export function getAwardDesignById(id: string): AwardDesign100 {
  return AWARD_DESIGNS_100.find((d) => d.id === id) || AWARD_DESIGNS_100[0];
}

export function getActiveAwardThresholds(): AwardTierThresholds {
  const t = appState.settings.awardTierThresholds;
  return {
    perfect: Math.max(95, Math.min(100, Number(t?.perfect ?? DEFAULT_AWARD_THRESHOLDS.perfect))),
    excellence: Math.max(80, Math.min(99, Number(t?.excellence ?? DEFAULT_AWARD_THRESHOLDS.excellence))),
    excellent: Math.max(70, Math.min(95, Number(t?.excellent ?? DEFAULT_AWARD_THRESHOLDS.excellent))),
    veryGood: Math.max(60, Math.min(89, Number(t?.veryGood ?? DEFAULT_AWARD_THRESHOLDS.veryGood))),
    good: Math.max(50, Math.min(79, Number(t?.good ?? DEFAULT_AWARD_THRESHOLDS.good))),
    goodStart: Math.max(30, Math.min(69, Number(t?.goodStart ?? DEFAULT_AWARD_THRESHOLDS.goodStart))),
    improvementDelta: Math.max(2, Math.min(30, Number(t?.improvementDelta ?? DEFAULT_AWARD_THRESHOLDS.improvementDelta)))
  };
}

// ==================== CONFIGURABLE 7-TIER EXAM RESULT CLASSIFIER ====================
export function classifyExamResult(pctRaw: number, customTh?: AwardTierThresholds): ScoreTierVisual {
  const th = customTh || getActiveAwardThresholds();
  const pct = Math.max(0, Math.min(100, Math.round(Number(pctRaw) || 0)));

  if (pct >= th.perfect) {
    return {
      category: 'perfect', tier: 7,
      labelAr: 'إنجاز استثنائي', badgeText: '💯 إنجاز استثنائي • علامة كاملة',
      starsFilled: 5, meterColor: '#059669', meterGlow: 'rgba(5,150,105,0.32)',
      autoMascot: 'crown', aiScenePrompt: 'triumphant golden celebration sunburst for a 100 percent exam score'
    };
  }
  if (pct >= th.excellence) {
    return {
      category: 'excellence', tier: 6,
      labelAr: 'تفوق متميز', badgeText: '🌟 تفوق متميز',
      starsFilled: 5, meterColor: '#047857', meterGlow: 'rgba(4,120,87,0.28)',
      autoMascot: 'lion', aiScenePrompt: 'bright golden pride aura celebrating top exam excellence'
    };
  }
  if (pct >= th.excellent) {
    return {
      category: 'excellent', tier: 5,
      labelAr: 'أداء ممتاز', badgeText: '🏅 أداء ممتاز',
      starsFilled: 4.5, meterColor: '#0D9488', meterGlow: 'rgba(13,148,136,0.26)',
      autoMascot: 'falcon', aiScenePrompt: 'bright sunlit sky symbolizing strong upward exam performance'
    };
  }
  if (pct >= th.veryGood) {
    return {
      category: 'very_good', tier: 4,
      labelAr: 'أداء جيد جداً', badgeText: '📈 أداء جيد جداً',
      starsFilled: 4, meterColor: '#0284C7', meterGlow: 'rgba(2,132,199,0.26)',
      autoMascot: 'fox', aiScenePrompt: 'cheerful clear morning sky encouraging continued exam progress'
    };
  }
  if (pct >= th.good) {
    return {
      category: 'good', tier: 3,
      labelAr: 'أداء جيد', badgeText: '✅ أداء جيد',
      starsFilled: 3.5, meterColor: '#2563EB', meterGlow: 'rgba(37,99,235,0.24)',
      autoMascot: 'dolphin', aiScenePrompt: 'warm encouraging daylight symbolizing steady learning growth'
    };
  }
  if (pct >= th.goodStart) {
    return {
      category: 'good_start', tier: 2,
      labelAr: 'بداية موفقة', badgeText: '🌱 بداية موفقة',
      starsFilled: 3, meterColor: '#D97706', meterGlow: 'rgba(217,119,6,0.24)',
      autoMascot: 'panda', aiScenePrompt: 'warm encouraging sunrise garden symbolizing a promising start'
    };
  }
  return {
    category: 'encourage', tier: 1,
    labelAr: 'تشجيع على التعلم والمحاولة', badgeText: '💪 تشجيع على التعلم والمحاولة',
    starsFilled: 2, meterColor: '#EA580C', meterGlow: 'rgba(234,88,12,0.24)',
    autoMascot: 'bunny', aiScenePrompt: 'gentle hopeful warm pastel sunrise garden inspiring courage and learning'
  };
}

// Backward-compatible alias for existing callers/tests
export function resolveScoreTierVisual(pctRaw: number): ScoreTierVisual {
  return classifyExamResult(pctRaw);
}

// ==================== NORMALIZE SCORE & COMPARE WITH PREVIOUS EXAM SAFELY ====================
export function computeNormalizedPct(score: number, totalPoints: number, fallbackPct?: number): number {
  const s = Number(score);
  const m = Number(totalPoints);
  if (Number.isFinite(m) && m > 0 && Number.isFinite(s) && s >= 0) {
    return Math.max(0, Math.min(100, Math.round((s / m) * 100)));
  }
  return Math.max(0, Math.min(100, Math.round(Number(fallbackPct) || 0)));
}

export function checkExamComparability(
  curExam: ExamRecord | undefined,
  prevExam: ExamRecord | undefined,
  curLevel?: string,
  prevLevel?: string
): { comparable: boolean; reason: string } {
  const s1 = normAr(curExam?.subject || '');
  const s2 = normAr(prevExam?.subject || '');
  if (s1 && s2 && s1 !== s2) {
    return { comparable: false, reason: 'اختباران بمادتين مختلفتين — لم تُحتسب مقارنة مباشرة' };
  }
  if (curLevel && prevLevel && curLevel !== prevLevel) {
    return { comparable: false, reason: 'اختلاف مستوى الصعوبة بين الاختبارين — مقارنة استرشادية فقط' };
  }
  return { comparable: true, reason: s1 ? 'مقارنة متوافقة في مادة ' + (curExam?.subject || '') : 'مقارنة مع الاختبار السابق للطالب' };
}

export function buildExamCardContext(
  result: StudentResult,
  allResults: StudentResult[] = appState.results,
  allExams: ExamRecord[] = appState.exams,
  overrides?: { subject?: string; grade?: string; examDate?: string }
): ExamCardContext {
  const th = getActiveAwardThresholds();
  const curExam = (allExams || []).find((e) => e.examId === result.examId);
  const pct = computeNormalizedPct(result.score, result.totalPoints, result.percentage);
  const score = Number.isFinite(Number(result.score)) ? Number(result.score) : pct;
  const totalPoints = Number(result.totalPoints) > 0 ? Number(result.totalPoints) : 100;

  const rev = Array.isArray(result.review) ? result.review : [];
  const correctCount = rev.length ? rev.filter((x) => Boolean(x.isCorrect)).length : null;
  const wrongCount = rev.length ? rev.filter((x) => !x.isCorrect).length : null;

  const levelMeta = getActiveLevelMeta().find((m) => m.id === result.levelId);
  const subject = (overrides?.subject || curExam?.subject || 'اختبار دراسي').trim();
  const grade = (overrides?.grade || curExam?.grade || levelMeta?.label || '').trim();
  const examDate = (overrides?.examDate || result.submittedAt || new Date().toLocaleDateString('ar-SY')).trim();

  // Locate chronologically earlier real exam result for the same student
  const normName = normAr(result.studentName);
  const curTime = Date.parse(result.submittedAt || '') || Date.now();
  const priorCandidates = (allResults || [])
    .filter((other) => {
      if (!other || other.submissionId === result.submissionId) return false;
      if (normAr(other.studentName) !== normName) return false;
      const ot = Date.parse(other.submittedAt || '') || 0;
      return ot < curTime || (ot === curTime && other.examId !== result.examId);
    })
    .sort((a, b) => (Date.parse(b.submittedAt || '') || 0) - (Date.parse(a.submittedAt || '') || 0));

  let previousResult: ExamCardContext['previousResult'] = null;
  let deltaPct: number | null = null;
  let comparable = false;
  let comparisonNote = '';

  if (priorCandidates.length) {
    // Prefer a comparable exam in the same subject & level first!
    const bestPrior =
      priorCandidates.find((p) => {
        const pe = (allExams || []).find((e) => e.examId === p.examId);
        return checkExamComparability(curExam, pe, result.levelId, p.levelId).comparable;
      }) || priorCandidates[0];

    const prevExam = (allExams || []).find((e) => e.examId === bestPrior.examId);
    const cmp = checkExamComparability(curExam, prevExam, result.levelId, bestPrior.levelId);
    const prevPct = computeNormalizedPct(bestPrior.score, bestPrior.totalPoints, bestPrior.percentage);
    previousResult = {
      examTitle: bestPrior.examTitle || 'اختبار سابق',
      score: Number(bestPrior.score) || 0,
      totalPoints: Number(bestPrior.totalPoints) > 0 ? Number(bestPrior.totalPoints) : 100,
      percentage: prevPct,
      submittedAt: bestPrior.submittedAt || ''
    };
    deltaPct = pct - prevPct;
    comparable = cmp.comparable;
    comparisonNote = cmp.reason;
  }

  const tier = classifyExamResult(pct, th);

  // Smart Category Recommendation Rule (Priority: 100% -> Improvement -> Perseverance -> Score Tier)
  let recommendedCategory: Exclude<AwardDesignFamily, 'all'> = tier.category;
  if (pct >= th.perfect) {
    recommendedCategory = 'perfect';
  } else if (comparable && deltaPct !== null && deltaPct >= th.improvementDelta) {
    recommendedCategory = 'improvement';
  } else if (comparable && deltaPct !== null && deltaPct <= -th.improvementDelta && pct < th.excellence) {
    recommendedCategory = 'perseverance';
  }

  return {
    studentName: result.studentName || 'طالب',
    studentId: result.submissionId || result.studentCode || '',
    examId: result.examId || '',
    examTitle: result.examTitle || 'اختبار',
    subject,
    grade,
    levelId: result.levelId || 'L2',
    score,
    totalPoints,
    percentage: pct,
    correctCount,
    wrongCount,
    examDate,
    previousResult,
    deltaPct,
    comparable,
    comparisonNote,
    tier,
    recommendedCategory
  };
}

// ==================== WCAG 2.2 AA/AAA PROGRAMMATIC CONTRAST GUARD ====================
function parseHexRgb(hex: string): [number, number, number] {
  const clean = String(hex || '').trim().replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
  }
  return [255, 255, 255];
}

function relLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function wcagContrastRatio(hexA: string, hexB: string): number {
  const l1 = relLuminance(hexA);
  const l2 = relLuminance(hexB);
  return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
}

export function ensureWcagInk(preferredHex: string, bgHex: string, minRatio = 4.5): string {
  if (/^#[0-9a-fA-F]{6}$/.test(preferredHex) && wcagContrastRatio(preferredHex, bgHex) >= minRatio) {
    return preferredHex;
  }
  const darkInk = '#111827';
  const lightInk = '#F8FAFC';
  return wcagContrastRatio(darkInk, bgHex) >= wcagContrastRatio(lightInk, bgHex) ? darkInk : lightInk;
}

// ==================== GENDER-AWARE ARABIC PHRASE SELECTION ====================
const FEMININE_FIRST_NAMES = new Set([
  'اماني', 'رحمه', 'خديجه', 'فاطمه', 'مريم', 'ساره', 'نور', 'ايه', 'زينب', 'عائشه',
  'سلمي', 'ليلي', 'جني', 'ملك', 'حلا', 'شهد', 'هدي', 'ندي', 'رغد', 'دعاء',
  'اسراء', 'اسماء', 'الاء', 'بتول', 'تسنيم', 'حفصه', 'رقيه', 'سميه', 'صفاء', 'ضحى',
  'مروه', 'ياسمين', 'هبه', 'لينا', 'رنا', 'دانه', 'رهف', 'شام', 'جود', 'غزل'
]);

export function isFeminineArabicStudent(studentName: string): boolean {
  const nm = normAr(studentName);
  if (!nm) return false;
  const prof = appState.studentProfiles?.[nm];
  if (prof?.gender === 'f') return true;
  if (prof?.gender === 'm') return false;
  const first = nm.split(' ')[0] || '';
  if (FEMININE_FIRST_NAMES.has(first)) return true;
  const rawFirst = String(studentName || '').trim().split(/\s+/)[0] || '';
  if (rawFirst.endsWith('ة') && !['حمزة', 'أسامة', 'معاوية', 'حذيفة', 'طلحة', 'عبيدة', 'قتيبة'].includes(rawFirst)) {
    return true;
  }
  return false;
}

export function pickExamMotivationalPhrase(ctx: ExamCardContext): string {
  const pool = EXAM_PHRASE_LIBRARY[ctx.recommendedCategory] || EXAM_PHRASE_LIBRARY.completion;
  const seed = Math.abs(String(ctx.studentName + ctx.examTitle).split('').reduce((a, c) => a + c.charCodeAt(0), 0));
  let phrase = pool[seed % pool.length];
  if (ctx.recommendedCategory === 'improvement' && ctx.comparable && ctx.deltaPct && ctx.deltaPct > 0) {
    phrase = 'رائع! لقد تحسّنت بمقدار ' + ctx.deltaPct + ' نقطة مئوية عن الاختبار السابق — ' + phrase;
  }
  return phrase;
}

let awSvgSeq = 0;
function uid(): string {
  awSvgSeq = (awSvgSeq + 1) % 999999;
  return 'm' + awSvgSeq;
}

export function buildCartoonMascotSvg(mascot: Exclude<AwardMascotId, 'auto'>, size = 186): string {
  const u = uid();
  const wrap = (inner: string, bg1: string, bg2: string, ring = '#F5C451') =>
    '<svg width="' + size + '" height="' + size + '" viewBox="0 0 200 200" style="display:block;margin:0 auto;filter:drop-shadow(0 10px 20px rgba(0,0,0,0.18));" aria-hidden="true">' +
    '<defs><radialGradient id="mb_' + u + '" cx="35%" cy="25%" r="75%"><stop offset="0%" stop-color="' + bg1 + '"/><stop offset="100%" stop-color="' + bg2 + '"/></radialGradient></defs>' +
    '<circle cx="100" cy="100" r="92" fill="url(#mb_' + u + ')" stroke="' + ring + '" stroke-width="6"/>' +
    '<circle cx="100" cy="100" r="83" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-dasharray="6 5"/>' +
    inner +
    '</svg>';

  if (mascot === 'lion') {
    return wrap(
      '<circle cx="100" cy="108" r="56" fill="#D97706"/>' +
      '<circle cx="62" cy="76" r="22" fill="#B45309"/><circle cx="138" cy="76" r="22" fill="#B45309"/>' +
      '<circle cx="52" cy="112" r="22" fill="#B45309"/><circle cx="148" cy="112" r="22" fill="#B45309"/>' +
      '<circle cx="72" cy="144" r="22" fill="#B45309"/><circle cx="128" cy="144" r="22" fill="#B45309"/>' +
      '<circle cx="68" cy="74" r="15" fill="#FBBF24"/><circle cx="68" cy="74" r="8" fill="#FDE68A"/>' +
      '<circle cx="132" cy="74" r="15" fill="#FBBF24"/><circle cx="132" cy="74" r="8" fill="#FDE68A"/>' +
      '<circle cx="100" cy="108" r="42" fill="#FCD34D"/>' +
      '<path d="M74 62 L80 38 L93 52 L100 32 L107 52 L120 38 L126 62 Z" fill="#F59E0B" stroke="#FFFBEB" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="84" cy="102" r="6" fill="#1E293B"/><circle cx="86" cy="100" r="2.2" fill="#FFFFFF"/>' +
      '<circle cx="116" cy="102" r="6" fill="#1E293B"/><circle cx="118" cy="100" r="2.2" fill="#FFFFFF"/>' +
      '<ellipse cx="73" cy="115" rx="7" ry="4.5" fill="#FB7185" opacity="0.55"/>' +
      '<ellipse cx="127" cy="115" rx="7" ry="4.5" fill="#FB7185" opacity="0.55"/>' +
      '<ellipse cx="100" cy="120" rx="18" ry="13" fill="#FFFBEB"/>' +
      '<polygon points="94,113 106,113 100,120" fill="#92400E"/>' +
      '<path d="M90 124 Q100 133 110 124" fill="none" stroke="#78350F" stroke-width="3.5" stroke-linecap="round"/>',
      '#FEF3C7', '#FDE68A', '#F59E0B'
    );
  }
  if (mascot === 'falcon') {
    return wrap(
      '<path d="M26 105 Q55 62 96 96 L88 134 Q52 124 26 105 Z" fill="#92400E"/>' +
      '<path d="M174 105 Q145 62 104 96 L112 134 Q148 124 174 105 Z" fill="#92400E"/>' +
      '<path d="M36 112 Q62 84 94 106 L88 128 Q58 122 36 112 Z" fill="#D97706"/>' +
      '<path d="M164 112 Q138 84 106 106 L112 128 Q142 122 164 112 Z" fill="#D97706"/>' +
      '<ellipse cx="100" cy="126" rx="30" ry="34" fill="#B45309"/>' +
      '<circle cx="100" cy="82" r="30" fill="#FFFBEB"/>' +
      '<path d="M78 72 Q100 58 122 72" fill="none" stroke="#D97706" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="88" cy="82" r="5.5" fill="#0F172A"/><circle cx="90" cy="80" r="2" fill="#FFFFFF"/>' +
      '<circle cx="112" cy="82" r="5.5" fill="#0F172A"/><circle cx="114" cy="80" r="2" fill="#FFFFFF"/>' +
      '<path d="M92 92 Q100 108 108 92 Q100 88 92 92 Z" fill="#F59E0B" stroke="#B45309" stroke-width="2"/>' +
      '<polygon points="100,122 104,132 115,132 106,138 109,149 100,142 91,149 94,138 85,132 96,132" fill="#FDE047"/>',
      '#E0F2FE', '#BAE6FD', '#0284C7'
    );
  }
  if (mascot === 'owl') {
    return wrap(
      '<ellipse cx="100" cy="116" rx="46" ry="50" fill="#7C3AED"/>' +
      '<ellipse cx="100" cy="128" rx="30" ry="30" fill="#EDE9FE"/>' +
      '<path d="M62 72 L76 54 L88 70 Z" fill="#6D28D9"/><path d="M138 72 L124 54 L112 70 Z" fill="#6D28D9"/>' +
      '<polygon points="62,56 100,40 138,56 100,68" fill="#1E1B4B" stroke="#F5C451" stroke-width="2.5"/>' +
      '<line x1="132" y1="56" x2="136" y2="74" stroke="#F5C451" stroke-width="3"/><circle cx="136" cy="76" r="4" fill="#F5C451"/>' +
      '<circle cx="82" cy="96" r="17" fill="#FFFFFF" stroke="#F59E0B" stroke-width="4"/>' +
      '<circle cx="118" cy="96" r="17" fill="#FFFFFF" stroke="#F59E0B" stroke-width="4"/>' +
      '<line x1="99" y1="96" x2="101" y2="96" stroke="#F59E0B" stroke-width="4"/>' +
      '<circle cx="82" cy="96" r="7" fill="#0F172A"/><circle cx="84" cy="94" r="2.5" fill="#FFFFFF"/>' +
      '<circle cx="118" cy="96" r="7" fill="#0F172A"/><circle cx="120" cy="94" r="2.5" fill="#FFFFFF"/>' +
      '<polygon points="94,108 106,108 100,118" fill="#F59E0B"/>' +
      '<path d="M84 134 Q100 144 116 134" fill="none" stroke="#8B5CF6" stroke-width="3" stroke-linecap="round"/>',
      '#F5F3FF', '#DDD6FE', '#7C3AED'
    );
  }
  if (mascot === 'fox') {
    return wrap(
      '<polygon points="56,96 64,44 96,76" fill="#EA580C"/><polygon points="64,84 68,56 86,74" fill="#FFEDD5"/>' +
      '<polygon points="144,96 136,44 104,76" fill="#EA580C"/><polygon points="136,84 132,56 114,74" fill="#FFEDD5"/>' +
      '<ellipse cx="100" cy="108" rx="48" ry="42" fill="#F97316"/>' +
      '<path d="M54 112 Q78 104 100 132 Q122 104 146 112 Q136 148 100 152 Q64 148 54 112 Z" fill="#FFFBEB"/>' +
      '<circle cx="82" cy="102" r="6" fill="#1E293B"/><circle cx="84" cy="100" r="2.2" fill="#FFFFFF"/>' +
      '<circle cx="118" cy="102" r="6" fill="#1E293B"/><circle cx="120" cy="100" r="2.2" fill="#FFFFFF"/>' +
      '<ellipse cx="70" cy="116" rx="7" ry="4" fill="#FB7185" opacity="0.5"/>' +
      '<ellipse cx="130" cy="116" rx="7" ry="4" fill="#FB7185" opacity="0.5"/>' +
      '<circle cx="100" cy="122" r="6" fill="#1E293B"/>' +
      '<path d="M90 132 Q100 140 110 132" fill="none" stroke="#9A3412" stroke-width="3.5" stroke-linecap="round"/>',
      '#FFF7ED', '#FED7AA', '#EA580C'
    );
  }
  if (mascot === 'panda') {
    return wrap(
      '<circle cx="64" cy="66" r="18" fill="#1E293B"/><circle cx="136" cy="66" r="18" fill="#1E293B"/>' +
      '<circle cx="100" cy="106" r="48" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="3"/>' +
      '<ellipse cx="78" cy="102" rx="14" ry="17" transform="rotate(-14 78 102)" fill="#1E293B"/>' +
      '<ellipse cx="122" cy="102" rx="14" ry="17" transform="rotate(14 122 102)" fill="#1E293B"/>' +
      '<circle cx="80" cy="100" r="5" fill="#FFFFFF"/><circle cx="81" cy="99" r="2.5" fill="#0F172A"/>' +
      '<circle cx="120" cy="100" r="5" fill="#FFFFFF"/><circle cx="119" cy="99" r="2.5" fill="#0F172A"/>' +
      '<ellipse cx="66" cy="119" rx="8" ry="4.5" fill="#FDA4AF" opacity="0.7"/>' +
      '<ellipse cx="134" cy="119" rx="8" ry="4.5" fill="#FDA4AF" opacity="0.7"/>' +
      '<ellipse cx="100" cy="116" rx="8" ry="5.5" fill="#1E293B"/>' +
      '<path d="M88 126 Q100 137 112 126" fill="none" stroke="#1E293B" stroke-width="3.5" stroke-linecap="round"/>' +
      '<path d="M138 152 Q154 134 162 122" fill="none" stroke="#10B981" stroke-width="5" stroke-linecap="round"/>' +
      '<ellipse cx="158" cy="126" rx="12" ry="6" transform="rotate(-35 158 126)" fill="#34D399"/>',
      '#ECFDF5', '#A7F3D0', '#10B981'
    );
  }
  if (mascot === 'dolphin') {
    return wrap(
      '<path d="M44 134 Q54 64 114 66 Q152 68 164 98 Q144 96 132 106 Q116 140 72 148 Q56 150 44 134 Z" fill="#0284C7"/>' +
      '<path d="M56 132 Q74 96 124 98 Q112 132 74 142 Z" fill="#E0F2FE"/>' +
      '<path d="M96 66 Q104 42 122 52 Q112 64 112 70 Z" fill="#0369A1"/>' +
      '<circle cx="134" cy="86" r="5" fill="#0F172A"/><circle cx="135.5" cy="84.5" r="1.8" fill="#FFFFFF"/>' +
      '<path d="M136 96 Q146 102 154 96" fill="none" stroke="#0C4A6E" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M36 154 Q68 140 100 154 Q132 168 164 152" fill="none" stroke="#38BDF8" stroke-width="6" stroke-linecap="round"/>',
      '#ECFEFF', '#A5F3FC', '#06B6D4'
    );
  }
  if (mascot === 'gazelle') {
    return wrap(
      '<path d="M84 68 Q70 36 58 34" fill="none" stroke="#78350F" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M116 68 Q130 36 142 34" fill="none" stroke="#78350F" stroke-width="6" stroke-linecap="round"/>' +
      '<ellipse cx="64" cy="82" rx="16" ry="8" transform="rotate(-24 64 82)" fill="#D97706"/>' +
      '<ellipse cx="136" cy="82" rx="16" ry="8" transform="rotate(24 136 82)" fill="#D97706"/>' +
      '<ellipse cx="100" cy="110" rx="34" ry="44" fill="#F59E0B"/>' +
      '<ellipse cx="100" cy="126" rx="22" ry="24" fill="#FFFBEB"/>' +
      '<circle cx="86" cy="100" r="6" fill="#1E293B"/><circle cx="88" cy="98" r="2.2" fill="#FFFFFF"/>' +
      '<circle cx="114" cy="100" r="6" fill="#1E293B"/><circle cx="116" cy="98" r="2.2" fill="#FFFFFF"/>' +
      '<ellipse cx="100" cy="124" rx="7" ry="5" fill="#78350F"/>' +
      '<path d="M92 134 Q100 142 108 134" fill="none" stroke="#78350F" stroke-width="3" stroke-linecap="round"/>',
      '#FEF9C3', '#FDE68A', '#D97706'
    );
  }
  if (mascot === 'bunny') {
    return wrap(
      '<ellipse cx="78" cy="58" rx="14" ry="36" transform="rotate(-10 78 58)" fill="#FFFFFF" stroke="#F472B6" stroke-width="3"/>' +
      '<ellipse cx="78" cy="60" rx="7" ry="24" transform="rotate(-10 78 60)" fill="#FBCFE8"/>' +
      '<ellipse cx="122" cy="58" rx="14" ry="36" transform="rotate(10 122 58)" fill="#FFFFFF" stroke="#F472B6" stroke-width="3"/>' +
      '<ellipse cx="122" cy="60" rx="7" ry="24" transform="rotate(10 122 60)" fill="#FBCFE8"/>' +
      '<circle cx="100" cy="116" r="44" fill="#FFFFFF" stroke="#F9A8D4" stroke-width="3"/>' +
      '<circle cx="84" cy="110" r="5.5" fill="#1E293B"/><circle cx="86" cy="108" r="2" fill="#FFFFFF"/>' +
      '<circle cx="116" cy="110" r="5.5" fill="#1E293B"/><circle cx="118" cy="108" r="2" fill="#FFFFFF"/>' +
      '<ellipse cx="72" cy="122" rx="8" ry="4.5" fill="#F472B6" opacity="0.55"/>' +
      '<ellipse cx="128" cy="122" rx="8" ry="4.5" fill="#F472B6" opacity="0.55"/>' +
      '<ellipse cx="100" cy="120" rx="6" ry="4.5" fill="#EC4899"/>' +
      '<path d="M90 129 Q100 138 110 129" fill="none" stroke="#9D174D" stroke-width="3.2" stroke-linecap="round"/>',
      '#FDF2F8', '#FCE7F3', '#EC4899'
    );
  }
  if (mascot === 'turtle') {
    return wrap(
      '<ellipse cx="100" cy="120" rx="52" ry="38" fill="#059669" stroke="#065F46" stroke-width="4"/>' +
      '<polygon points="100,88 124,104 116,132 84,132 76,104" fill="#34D399" opacity="0.85"/>' +
      '<circle cx="148" cy="106" r="22" fill="#86EFAC" stroke="#15803D" stroke-width="3"/>' +
      '<circle cx="154" cy="102" r="4.5" fill="#0F172A"/><circle cx="155.5" cy="100.5" r="1.6" fill="#FFFFFF"/>' +
      '<path d="M144 114 Q153 121 162 114" fill="none" stroke="#14532D" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="66" cy="150" rx="14" ry="9" fill="#4ADE80"/><ellipse cx="126" cy="150" rx="14" ry="9" fill="#4ADE80"/>' +
      '<polygon points="100,40 105,54 120,54 108,62 112,76 100,68 88,76 92,62 80,54 95,54" fill="#FACC15"/>',
      '#F0FDF4', '#BBF7D0', '#16A34A'
    );
  }
  if (mascot === 'rocket') {
    return wrap(
      '<path d="M100 30 Q130 62 126 122 L74 122 Q70 62 100 30 Z" fill="#F8FAFC" stroke="#38BDF8" stroke-width="4"/>' +
      '<path d="M100 30 Q116 48 120 66 L80 66 Q84 48 100 30 Z" fill="#EF4444"/>' +
      '<circle cx="100" cy="92" r="16" fill="#38BDF8" stroke="#0284C7" stroke-width="4"/>' +
      '<circle cx="96" cy="88" r="5" fill="#E0F2FE"/>' +
      '<path d="M74 102 L50 132 L76 126 Z" fill="#F59E0B"/><path d="M126 102 L150 132 L124 126 Z" fill="#F59E0B"/>' +
      '<path d="M86 124 Q100 172 114 124 Z" fill="#F97316"/><path d="M92 124 Q100 156 108 124 Z" fill="#FDE047"/>',
      '#0F172A', '#1E3A8A', '#38BDF8'
    );
  }
  if (mascot === 'crown') {
    return wrap(
      '<path d="M40 138 L48 70 L80 102 L100 54 L120 102 L152 70 L160 138 Z" fill="#F5C451" stroke="#B45309" stroke-width="4" stroke-linejoin="round"/>' +
      '<rect x="40" y="134" width="120" height="18" rx="9" fill="#D97706"/>' +
      '<circle cx="100" cy="48" r="9" fill="#FEF08A"/><circle cx="46" cy="64" r="7" fill="#FEF08A"/><circle cx="154" cy="64" r="7" fill="#FEF08A"/>' +
      '<circle cx="100" cy="116" r="10" fill="#10B981"/><circle cx="72" cy="122" r="7" fill="#EF4444"/><circle cx="128" cy="122" r="7" fill="#3B82F6"/>',
      '#1E1B16', '#3B2810', '#F5C451'
    );
  }
  if (mascot === 'lantern') {
    return wrap(
      '<line x1="100" y1="22" x2="100" y2="54" stroke="#F5C451" stroke-width="5"/>' +
      '<path d="M72 68 Q100 42 128 68 Z" fill="#D97706" stroke="#FDE68A" stroke-width="3"/>' +
      '<polygon points="68,68 132,68 122,138 78,138" fill="#FEF9C3" stroke="#F59E0B" stroke-width="4"/>' +
      '<ellipse cx="100" cy="108" rx="14" ry="20" fill="#F59E0B"/>' +
      '<ellipse cx="100" cy="112" rx="7" ry="11" fill="#FFFBEB"/>' +
      '<rect x="70" y="138" width="60" height="14" rx="7" fill="#059669"/>',
      '#042F2E', '#064E3B', '#F5C451'
    );
  }
  if (mascot === 'sprout') {
    return wrap(
      '<ellipse cx="100" cy="154" rx="54" ry="16" fill="#92400E"/>' +
      '<path d="M100 152 Q100 108 100 72" fill="none" stroke="#16A34A" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M100 106 Q54 96 50 64 Q86 64 100 94 Z" fill="#22C55E"/>' +
      '<path d="M100 98 Q146 88 150 56 Q114 56 100 86 Z" fill="#10B981"/>' +
      '<circle cx="100" cy="52" r="14" fill="#FACC15" opacity="0.9"/>',
      '#ECFDF5', '#BBF7D0', '#10B981'
    );
  }
  if (mascot === 'star') {
    return wrap(
      '<polygon points="100,28 120,76 172,80 132,114 144,166 100,138 56,166 68,114 28,80 80,76" fill="#FACC15" stroke="#D97706" stroke-width="5" stroke-linejoin="round"/>' +
      '<circle cx="88" cy="96" r="5" fill="#78350F"/><circle cx="112" cy="96" r="5" fill="#78350F"/>' +
      '<path d="M88 112 Q100 122 112 112" fill="none" stroke="#78350F" stroke-width="4" stroke-linecap="round"/>',
      '#FFFBEB', '#FDE68A', '#F59E0B'
    );
  }
  return wrap(
    '<path d="M64 52 H136 V96 C136 122 118 136 100 136 C82 136 64 122 64 96 Z" fill="#F5C451" stroke="#B45309" stroke-width="4"/>' +
    '<path d="M64 62 H46 C46 92 56 104 68 104" fill="none" stroke="#D97706" stroke-width="7" stroke-linecap="round"/>' +
    '<path d="M136 62 H154 C154 92 144 104 132 104" fill="none" stroke="#D97706" stroke-width="7" stroke-linecap="round"/>' +
    '<rect x="92" y="136" width="16" height="22" fill="#D97706"/>' +
    '<rect x="70" y="156" width="60" height="14" rx="7" fill="#92400E"/>' +
    '<polygon points="100,66 105,80 120,80 108,88 112,102 100,94 88,102 92,88 80,80 95,80" fill="#FFFBEB"/>',
    '#FFFBEB', '#FDE68A', '#D97706'
  );
}

function buildSafeFrameSvg(frame: AwardFrameKind, p: CardPalette100, W: number, H: number): string {
  const u = uid();
  const wm =
    '<text x="' + (W / 2) + '" y="' + (H / 2) + '" text-anchor="middle" font-family="Cairo,sans-serif" font-size="94" font-weight="900" fill="' + p.ink + '" opacity="0.035" transform="rotate(-24 ' + (W / 2) + ' ' + (H / 2) + ')">' +
    esc(appState.settings.schoolName || 'مدرسة التوحيد') + '</text>';

  if (frame === 'andalus_arch') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
      '<defs><radialGradient id="af_' + u + '" cx="50%" cy="10%" r="65%"><stop offset="0%" stop-color="' + p.accent + '" stop-opacity="0.18"/><stop offset="100%" stop-color="' + p.accent + '" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#af_' + u + ')"/>' + wm +
      '<rect x="16" y="16" width="' + (W - 32) + '" height="' + (H - 32) + '" rx="34" fill="none" stroke="' + p.accent + '" stroke-opacity="0.55" stroke-width="4"/>' +
      '<path d="M 28 84 L 28 28 L 84 28 M ' + (W - 84) + ' 28 L ' + (W - 28) + ' 28 L ' + (W - 28) + ' 84 M 28 ' + (H - 84) + ' L 28 ' + (H - 28) + ' L 84 ' + (H - 28) + ' M ' + (W - 84) + ' ' + (H - 28) + ' L ' + (W - 28) + ' ' + (H - 28) + ' L ' + (W - 28) + ' ' + (H - 84) + '" fill="none" stroke="' + p.accent + '" stroke-width="5" stroke-linecap="round"/>' +
      '</svg>'
    );
  }
  if (frame === 'sunburst_rays') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
      '<defs><radialGradient id="sb_' + u + '" cx="50%" cy="35%" r="62%"><stop offset="0%" stop-color="' + p.accent + '" stop-opacity="0.22"/><stop offset="100%" stop-color="' + p.accent + '" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#sb_' + u + ')"/>' + wm +
      '<rect x="16" y="16" width="' + (W - 32) + '" height="' + (H - 32) + '" rx="34" fill="none" stroke="' + p.accent + '" stroke-opacity="0.48" stroke-width="4"/>' +
      '</svg>'
    );
  }
  if (frame === 'stars_confetti') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
      '<circle cx="70" cy="70" r="110" fill="' + p.accent + '" opacity="0.12"/>' +
      '<circle cx="' + (W - 70) + '" cy="' + (H - 70) + '" r="130" fill="' + p.accent2 + '" opacity="0.12"/>' + wm +
      '<rect x="16" y="16" width="' + (W - 32) + '" height="' + (H - 32) + '" rx="36" fill="none" stroke="' + p.accent + '" stroke-opacity="0.45" stroke-width="4" stroke-dasharray="16 10"/>' +
      '</svg>'
    );
  }
  if (frame === 'cosmic_orbits') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' + wm +
      '<ellipse cx="' + (W / 2) + '" cy="' + (H / 2) + '" rx="' + (W * 0.46) + '" ry="' + (H * 0.36) + '" fill="none" stroke="' + p.accent + '" stroke-opacity="0.18" stroke-width="2.5" transform="rotate(-12 ' + (W / 2) + ' ' + (H / 2) + ')"/>' +
      '<rect x="16" y="16" width="' + (W - 32) + '" height="' + (H - 32) + '" rx="34" fill="none" stroke="' + p.accent + '" stroke-opacity="0.42" stroke-width="3.5"/>' +
      '</svg>'
    );
  }
  if (frame === 'geometric_grid') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
      '<defs><pattern id="gg_' + u + '" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M 44 0 L 0 0 0 44" fill="none" stroke="' + p.accent + '" stroke-opacity="0.06" stroke-width="1.2"/></pattern></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#gg_' + u + ')"/>' + wm +
      '<rect x="0" y="0" width="' + W + '" height="16" fill="' + p.accent + '"/>' +
      '<rect x="0" y="' + (H - 12) + '" width="' + W + '" height="12" fill="' + p.accent2 + '"/>' +
      '</svg>'
    );
  }
  return (
    '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' + wm +
    '<rect x="16" y="16" width="' + (W - 32) + '" height="' + (H - 32) + '" rx="34" fill="none" stroke="' + p.accent + '" stroke-opacity="0.52" stroke-width="4"/>' +
    '<rect x="28" y="28" width="' + (W - 56) + '" height="' + (H - 56) + '" rx="22" fill="none" stroke="' + p.accent2 + '" stroke-opacity="0.24" stroke-width="1.8"/>' +
    '</svg>'
  );
}

function fitNameFontSize(name: string, basePx = 68): number {
  const len = String(name || '').trim().length;
  if (len <= 15) return basePx;
  if (len <= 24) return Math.round(basePx * 0.86);
  if (len <= 34) return Math.round(basePx * 0.72);
  return Math.round(basePx * 0.60);
}

function buildSerialCode(r: StudentResult): string {
  const yr = new Date().getFullYear();
  const seed = String(r.submissionId || r.studentName || 'TW').split('').reduce((a, c) => ((a * 31) + c.charCodeAt(0)) % 9999, 1024);
  return 'EX-' + yr + '-' + String(seed).padStart(4, '0');
}

export function buildHonorCard100x100Html(params: {
  result: StudentResult;
  designId: string;
  paletteId: string;
  mascotId: AwardMascotId;
  aiMascotDataUrl?: string;
  ratio: string;
  customTitle: string;
  customSub: string;
  customNote: string;
  customSubject?: string;
  customGrade?: string;
  customDate?: string;
  customSchool?: string;
  customTeacher?: string;
  hideScore: boolean;
  qrSvg: string;
  dateStr: string;
  editable: boolean;
}): { html: string; W: number; H: number } {
  const isLand = params.ratio === '16:9' || params.ratio === 'a4_land';
  const W = isLand ? 1520 : 1080;
  const H = params.ratio === '1:1' ? 1080 : params.ratio === '9:16' ? 1720 : isLand ? 1080 : 1350;

  const r = params.result;
  const ctx = buildExamCardContext(r, appState.results, appState.exams, {
    subject: params.customSubject,
    grade: params.customGrade,
    examDate: params.customDate || params.dateStr
  });
  const design = getAwardDesignById(params.designId);
  const pal = getCardPaletteById(params.paletteId || design.defaultPalette);

  const pct = ctx.percentage;
  const markFrac = ctx.score + ' / ' + ctx.totalPoints;
  const tier = ctx.tier;
  const gradeTxt = tier.labelAr;
  const isFem = isFeminineArabicStudent(ctx.studentName);
  const resolvedMascot: Exclude<AwardMascotId, 'auto'> =
    params.mascotId === 'auto' ? tier.autoMascot : params.mascotId;

  const outerTitleInk = ensureWcagInk(pal.titleInk, pal.bg, 4.5);
  const outerMutedInk = ensureWcagInk(pal.muted, pal.bg2, 4.5);
  const cardTitleInk = ensureWcagInk(pal.cardTitle, pal.cardBg, 7.0);
  const cardBodyInk = ensureWcagInk(pal.cardText, pal.cardBg, 4.5);
  const accentBtnInk = ensureWcagInk('#FFFFFF', pal.accent, 4.5);
  const meterBtnInk = ensureWcagInk('#FFFFFF', tier.meterColor, 4.5);

  const ce = params.editable ? ' contenteditable="true" spellcheck="false"' : '';
  const schoolName = (params.customSchool || appState.settings.schoolName || 'مدرسة التوحيد').trim();
  const sigName = (params.customTeacher || appState.settings.signature || 'جمال خالد قطريب').trim();
  const titleStr = params.customTitle.trim() || design.name;
  const subStr = params.customSub.trim() || (isFem ? 'بطاقة نتيجة اختبار للطالبة:' : 'بطاقة نتيجة اختبار للطالب:');
  const praiseStr = params.customNote.trim() || pickExamMotivationalPhrase(ctx);
  const serialId = buildSerialCode(r);

  // Real exam telemetry chips: Subject + Grade + Correct/Wrong + Previous Exam Delta!
  const metaParts: string[] = [];
  if (ctx.subject) metaParts.push('📚 ' + esc(ctx.subject));
  if (ctx.grade) metaParts.push('🎓 ' + esc(ctx.grade));
  if (ctx.correctCount !== null && ctx.wrongCount !== null) {
    metaParts.push('✓ صحيحة: <bdi dir="ltr">' + ctx.correctCount + '</bdi> • خاطئة: <bdi dir="ltr">' + ctx.wrongCount + '</bdi>');
  }
  const examMetaLine =
    '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;font-size:21px;font-weight:800;color:' + cardBodyInk + ';">' +
    '<span class="ab-editable"' + ce + ' style="padding:5px 18px;border-radius:999px;background:' + pal.accentSoft + ';color:' + cardTitleInk + ';">📝 ' + esc(ctx.examTitle) + '</span>' +
    metaParts.map((mp) => '<span style="padding:5px 14px;border-radius:999px;border:1.5px solid ' + pal.cardBorder + ';background:' + pal.cardBg + ';color:' + cardBodyInk + ';">' + mp + '</span>').join('') +
    '</div>';

  // Delta Comparison Badge (ONLY shown when real prior exam exists!)
  const deltaBadgeHtml =
    ctx.previousResult && ctx.deltaPct !== null
      ? '<div style="display:inline-flex;align-items:center;gap:8px;padding:6px 18px;border-radius:999px;background:' +
        (ctx.comparable && ctx.deltaPct > 0 ? '#059669' : (ctx.comparable && ctx.deltaPct < 0 ? '#D97706' : pal.accent)) +
        ';color:#FFFFFF;font-size:20px;font-weight:900;">' +
        (ctx.comparable && ctx.deltaPct > 0
          ? '🚀 تحسّن <bdi dir="ltr">+' + ctx.deltaPct + '%</bdi> عن الاختبار السابق (<bdi dir="ltr">' + ctx.previousResult.percentage + '%</bdi>)'
          : ctx.comparable && ctx.deltaPct < 0
            ? '🔄 السابق <bdi dir="ltr">' + ctx.previousResult.percentage + '%</bdi> — نحو عودة أقوى في القادم'
            : '📊 الاختبار السابق: <bdi dir="ltr">' + ctx.previousResult.percentage + '%</bdi>') +
        '</div>'
      : '';

  const logoHtml = appState.settings.schoolLogoDataUrl
    ? '<img src="' + appState.settings.schoolLogoDataUrl + '" style="width:76px;height:76px;border-radius:20px;object-fit:cover;border:2.5px solid ' + pal.accent + ';box-shadow:0 6px 14px rgba(0,0,0,0.16);flex-shrink:0;" alt=""/>'
    : '<div style="width:76px;height:76px;border-radius:20px;background:' + pal.cardBg + ';border:2.5px solid ' + pal.accent + ';display:flex;align-items:center;justify-content:center;font-size:36px;flex-shrink:0;">' + design.icon + '</div>';

  const qrBoxHtml = params.qrSvg
    ? '<div style="background:#FFFFFF;padding:6px;border-radius:12px;border:1.5px solid rgba(15,23,42,0.15);display:inline-flex;flex-shrink:0;box-shadow:0 4px 12px rgba(0,0,0,0.14);">' + params.qrSvg + '</div>'
    : '<div style="width:76px;flex-shrink:0;"></div>';

  const makeMascot = (sz: number) =>
    params.aiMascotDataUrl
      ? '<div style="width:' + sz + 'px;height:' + sz + 'px;border-radius:50%;overflow:hidden;border:6px solid ' + pal.accent + ';box-shadow:0 14px 30px rgba(0,0,0,0.22);margin:0 auto;flex-shrink:0;background:' + pal.cardBg + ';"><img crossorigin="anonymous" src="' + params.aiMascotDataUrl + '" style="width:100%;height:100%;object-fit:cover;display:block;" alt=""/></div>'
      : buildCartoonMascotSvg(resolvedMascot, sz);

  const starsHtml = (sz = 36) =>
    [1, 2, 3, 4, 5].map((n) => {
      const active = n <= Math.floor(tier.starsFilled);
      const half = !active && n - 0.5 <= tier.starsFilled;
      const col = active || half ? '#F59E0B' : 'rgba(148,163,184,0.40)';
      return '<span style="font-size:' + sz + 'px;line-height:1;color:' + col + ';">' + (active || half ? '★' : '☆') + '</span>';
    }).join('');

  const meterBarHtml = (widthPct = Math.max(8, pct)) =>
    '<div style="width:100%;height:18px;border-radius:999px;background:rgba(148,163,184,0.25);overflow:hidden;border:1.5px solid rgba(148,163,184,0.38);">' +
      '<div style="width:' + widthPct + '%;height:100%;border-radius:999px;background:linear-gradient(90deg,' + tier.meterColor + ' 0%,' + pal.accent + ' 100%);"></div>' +
    '</div>';

  const scorePlaqueHtml = params.hideScore
    ? '<div style="width:100%;max-width:780px;padding:16px 26px;border-radius:26px;background:' + pal.accentSoft + ';border:2.5px solid ' + pal.accent + ';display:flex;align-items:center;justify-content:space-between;gap:14px;">' +
        '<span style="font-size:32px;font-weight:900;color:' + cardTitleInk + ';">' + esc(tier.badgeText) + '</span>' +
        '<div style="display:flex;gap:5px;">' + starsHtml(38) + '</div>' +
      '</div>'
    : '<div style="width:100%;max-width:830px;padding:16px 24px;border-radius:26px;background:' + (pal.dark ? 'rgba(255,255,255,0.06)' : '#F8FAFC') + ';border:3px solid ' + tier.meterColor + ';box-shadow:0 10px 24px ' + tier.meterGlow + ';display:flex;flex-direction:column;gap:10px;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;">' +
          '<div style="display:flex;align-items:center;gap:16px;">' +
            '<span style="font-size:78px;font-weight:900;line-height:0.95;color:' + tier.meterColor + ';"><bdi dir="ltr">' + pct + '%</bdi></span>' +
            '<div style="display:flex;flex-direction:column;align-items:flex-start;gap:4px;">' +
              '<span style="padding:6px 18px;border-radius:999px;background:' + tier.meterColor + ';color:' + meterBtnInk + ';font-size:26px;font-weight:900;">العلامة: <bdi dir="ltr">' + esc(markFrac) + '</bdi></span>' +
              '<span style="font-size:21px;font-weight:800;color:' + cardBodyInk + ';">' + esc(gradeTxt) + '</span>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">' +
            '<div style="display:flex;gap:4px;">' + starsHtml(36) + '</div>' +
            '<span style="font-size:20px;font-weight:900;color:' + cardTitleInk + ';">' + esc(tier.badgeText) + '</span>' +
          '</div>' +
        '</div>' +
        meterBarHtml() +
      '</div>';

  const mastheadHtml =
    '<div style="position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:16px;">' +
      logoHtml +
      '<div style="flex:1;text-align:center;min-width:0;">' +
        '<div style="font-size:32px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + outerTitleInk + ';line-height:1.2;">' + esc(schoolName) + '</div>' +
        '<div style="display:inline-flex;align-items:center;gap:8px;padding:7px 26px;border-radius:999px;background:' + pal.accent + ';color:' + accentBtnInk + ';font-size:24px;font-weight:900;margin-top:6px;box-shadow:0 6px 16px rgba(0,0,0,0.16);">' +
          '<span>' + design.icon + '</span><span class="ab-editable"' + ce + '>' + esc(titleStr) + '</span>' +
        '</div>' +
      '</div>' +
      qrBoxHtml +
    '</div>';

  const footerHtml =
    '<div style="position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:14px;padding-top:12px;border-top:2px solid ' + pal.rule + ';">' +
      '<div style="font-size:20px;font-weight:800;color:' + outerMutedInk + ';">' + esc(ctx.examDate) + ' &nbsp;•&nbsp; <bdi dir="ltr">' + esc(serialId) + '</bdi></div>' +
      '<div style="font-family:Aref Ruqaa,Amiri,serif;font-size:34px;font-weight:700;color:' + outerTitleInk + ';line-height:1.1;">' + esc(sigName) + '</div>' +
    '</div>';

  const nameSz = fitNameFontSize(ctx.studentName, isLand ? 66 : 70);
  const lay = isLand ? 'editorial_split' : design.layout;
  let bodyContent = '';

  if (lay === 'editorial_split') {
    const sideInk = ensureWcagInk('#FFFFFF', tier.meterColor, 4.5);
    bodyContent =
      '<div style="position:relative;z-index:3;flex:1;display:grid;grid-template-columns:340px minmax(0,1fr);border-radius:34px;overflow:hidden;border:3px solid ' + pal.accent + ';box-shadow:0 20px 48px rgba(0,0,0,0.18);">' +
        '<div style="background:linear-gradient(165deg,' + tier.meterColor + ' 0%,' + pal.accent2 + ' 100%);color:' + sideInk + ';padding:26px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;">' +
          makeMascot(182) +
          (params.hideScore
            ? '<div style="font-size:32px;font-weight:900;">' + esc(gradeTxt) + '</div>'
            : '<div style="font-size:84px;font-weight:900;line-height:0.95;"><bdi dir="ltr">' + pct + '%</bdi></div>' +
              '<div style="padding:7px 22px;border-radius:999px;background:rgba(255,255,255,0.22);border:2px solid rgba(255,255,255,0.55);font-size:26px;font-weight:900;">العلامة: <bdi dir="ltr">' + esc(markFrac) + '</bdi></div>') +
          '<div style="display:flex;gap:4px;">' + starsHtml(34) + '</div>' +
          '<div style="font-size:20px;font-weight:900;">' + esc(tier.labelAr) + '</div>' +
        '</div>' +
        '<div style="background:' + pal.cardBg + ';padding:30px 34px;display:flex;flex-direction:column;justify-content:center;gap:14px;text-align:right;">' +
          '<div style="font-size:22px;font-weight:800;color:' + cardBodyInk + ';">' + esc(subStr) + '</div>' +
          '<h2 class="ab-editable"' + ce + ' style="margin:0;font-size:' + fitNameFontSize(ctx.studentName, 64) + 'px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + cardTitleInk + ';line-height:1.18;">' + esc(ctx.studentName) + '</h2>' +
          examMetaLine +
          deltaBadgeHtml +
          meterBarHtml() +
          '<p class="ab-editable"' + ce + ' style="margin:4px 0 0;font-size:25px;font-weight:700;color:' + cardBodyInk + ';line-height:1.58;">' + esc(praiseStr) + '</p>' +
        '</div>' +
      '</div>';
  } else if (lay === 'storybook_poster') {
    bodyContent =
      '<div style="position:relative;z-index:3;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:space-between;border-radius:44px;background:' + pal.cardBg + ';border:4px solid ' + pal.accent + ';box-shadow:0 20px 48px rgba(0,0,0,0.16);overflow:hidden;">' +
        '<div style="width:100%;background:linear-gradient(135deg,' + pal.accent + ' 0%,' + pal.accent2 + ' 100%);padding:18px 32px 54px;text-align:center;">' +
          '<div style="font-size:25px;font-weight:900;color:' + accentBtnInk + ';">' + esc(tier.badgeText) + '</div>' +
        '</div>' +
        '<div style="margin-top:-74px;position:relative;z-index:4;">' + makeMascot(176) + '</div>' +
        '<div style="flex:1;width:100%;padding:10px 34px 22px;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;text-align:center;gap:8px;">' +
          '<h2 class="ab-editable"' + ce + ' style="margin:0;font-size:' + nameSz + 'px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + cardTitleInk + ';line-height:1.15;">' + esc(ctx.studentName) + '</h2>' +
          examMetaLine +
          deltaBadgeHtml +
          scorePlaqueHtml +
          '<p class="ab-editable"' + ce + ' style="margin:0;max-width:780px;font-size:24px;font-weight:700;color:' + cardBodyInk + ';line-height:1.56;">' + esc(praiseStr) + '</p>' +
        '</div>' +
      '</div>';
  } else if (lay === 'hero_score_banner') {
    bodyContent =
      '<div style="position:relative;z-index:3;flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:14px;">' +
        '<div style="display:grid;grid-template-columns:240px minmax(0,1fr);gap:16px;align-items:stretch;">' +
          '<div style="background:' + pal.cardBg + ';border:3px solid ' + pal.accent + ';border-radius:30px;padding:16px;display:flex;align-items:center;justify-content:center;">' +
            makeMascot(180) +
          '</div>' +
          '<div style="background:' + pal.cardBg + ';border:3px solid ' + tier.meterColor + ';border-radius:30px;padding:20px 26px;display:flex;flex-direction:column;justify-content:center;gap:10px;">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
              '<span style="font-size:23px;font-weight:900;color:' + cardTitleInk + ';">' + esc(tier.badgeText) + '</span>' +
              '<div style="display:flex;gap:4px;">' + starsHtml(34) + '</div>' +
            '</div>' +
            (params.hideScore
              ? '<div style="font-size:44px;font-weight:900;color:' + tier.meterColor + ';">' + esc(gradeTxt) + '</div>'
              : '<div style="display:flex;align-items:baseline;gap:16px;flex-wrap:wrap;">' +
                  '<span style="font-size:84px;font-weight:900;line-height:0.95;color:' + tier.meterColor + ';"><bdi dir="ltr">' + pct + '%</bdi></span>' +
                  '<span style="padding:7px 20px;border-radius:999px;background:' + tier.meterColor + ';color:' + meterBtnInk + ';font-size:26px;font-weight:900;">العلامة: <bdi dir="ltr">' + esc(markFrac) + '</bdi></span>' +
                '</div>') +
            meterBarHtml() +
          '</div>' +
        '</div>' +
        '<div style="flex:1;background:' + pal.cardBg + ';border:3px solid ' + pal.accent + ';border-radius:32px;padding:22px 32px;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;text-align:center;gap:8px;">' +
          '<div style="font-size:21px;font-weight:800;color:' + cardBodyInk + ';">' + esc(subStr) + '</div>' +
          '<h2 class="ab-editable"' + ce + ' style="margin:0;font-size:' + nameSz + 'px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + cardTitleInk + ';line-height:1.15;">' + esc(ctx.studentName) + '</h2>' +
          examMetaLine +
          deltaBadgeHtml +
          '<p class="ab-editable"' + ce + ' style="margin:0;max-width:820px;font-size:24px;font-weight:700;color:' + cardBodyInk + ';line-height:1.56;">' + esc(praiseStr) + '</p>' +
        '</div>' +
      '</div>';
  } else if (lay === 'modern_bento') {
    bodyContent =
      '<div style="position:relative;z-index:3;flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:14px;">' +
        '<div style="background:' + pal.cardBg + ';border:2.5px solid ' + pal.cardBorder + ';border-radius:28px;padding:20px 26px;display:flex;align-items:center;gap:20px;">' +
          makeMascot(148) +
          '<div style="flex:1;min-width:0;text-align:right;">' +
            '<div style="font-size:20px;font-weight:800;color:' + cardBodyInk + ';margin-bottom:4px;">' + esc(subStr) + '</div>' +
            '<h2 class="ab-editable"' + ce + ' style="margin:0 0 6px;font-size:' + fitNameFontSize(ctx.studentName, 62) + 'px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + cardTitleInk + ';line-height:1.14;">' + esc(ctx.studentName) + '</h2>' +
            examMetaLine +
          '</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1.15fr 0.85fr;gap:14px;">' +
          '<div style="background:' + pal.cardBg + ';border:3px solid ' + tier.meterColor + ';border-radius:26px;padding:18px 22px;display:flex;flex-direction:column;justify-content:center;gap:10px;">' +
            (params.hideScore
              ? '<div style="font-size:36px;font-weight:900;color:' + tier.meterColor + ';">' + esc(gradeTxt) + '</div>'
              : '<div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;">' +
                  '<span style="font-size:74px;font-weight:900;line-height:0.95;color:' + tier.meterColor + ';"><bdi dir="ltr">' + pct + '%</bdi></span>' +
                  '<span style="padding:6px 16px;border-radius:999px;background:' + tier.meterColor + ';color:' + meterBtnInk + ';font-size:24px;font-weight:900;"><bdi dir="ltr">' + esc(markFrac) + '</bdi></span>' +
                '</div>') +
            meterBarHtml() +
          '</div>' +
          '<div style="background:' + pal.cardBg + ';border:2.5px solid ' + pal.accent + ';border-radius:26px;padding:18px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;">' +
            '<div style="display:flex;gap:4px;">' + starsHtml(34) + '</div>' +
            '<div style="font-size:22px;font-weight:900;color:' + cardTitleInk + ';">' + esc(tier.labelAr) + '</div>' +
            (deltaBadgeHtml || '<div style="font-size:19px;font-weight:800;color:' + cardBodyInk + ';">' + esc(ctx.subject) + '</div>') +
          '</div>' +
        '</div>' +
        '<div style="flex:1;background:' + pal.cardBg + ';border:2.5px solid ' + pal.cardBorder + ';border-right:10px solid ' + pal.accent + ';border-radius:26px;padding:20px 26px;display:flex;align-items:center;">' +
          '<p class="ab-editable"' + ce + ' style="margin:0;font-size:25px;font-weight:700;color:' + cardBodyInk + ';line-height:1.58;">' + esc(praiseStr) + '</p>' +
        '</div>' +
      '</div>';
  } else if (lay === 'growth_journey') {
    const th = getActiveAwardThresholds();
    const steps = [
      { lbl: 'بداية',  min: th.goodStart },
      { lbl: 'جيد',    min: th.good },
      { lbl: 'ممتاز',  min: th.excellent },
      { lbl: 'تفوّق',  min: th.excellence }
    ];
    const ladderHtml =
      '<div style="width:100%;max-width:820px;display:grid;grid-template-columns:repeat(4,1fr);gap:10px;">' +
      steps.map((st, idx) => {
        const lit = pct >= st.min;
        const bgS = lit ? tier.meterColor : 'rgba(148,163,184,0.18)';
        const inkS = lit ? meterBtnInk : cardBodyInk;
        return '<div style="padding:10px 8px;border-radius:16px;background:' + bgS + ';color:' + inkS + ';font-size:20px;font-weight:900;text-align:center;border:2px solid ' + (lit ? tier.meterColor : 'rgba(148,163,184,0.3)') + ';">' + (idx + 1) + '. ' + st.lbl + (lit ? ' ✓' : '') + '</div>';
      }).join('') +
      '</div>';

    bodyContent =
      '<div style="position:relative;z-index:3;flex:1;background:' + pal.cardBg + ';border:3px solid ' + tier.meterColor + ';border-radius:36px;padding:22px 32px;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;text-align:center;gap:10px;">' +
        makeMascot(162) +
        '<h2 class="ab-editable"' + ce + ' style="margin:0;font-size:' + nameSz + 'px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + cardTitleInk + ';line-height:1.14;">' + esc(ctx.studentName) + '</h2>' +
        examMetaLine +
        deltaBadgeHtml +
        scorePlaqueHtml +
        ladderHtml +
        '<p class="ab-editable"' + ce + ' style="margin:0;max-width:800px;font-size:24px;font-weight:700;color:' + cardBodyInk + ';line-height:1.56;">' + esc(praiseStr) + '</p>' +
      '</div>';
  } else {
    const isDiploma = lay === 'luxury_diploma';
    const isArch = lay === 'andalus_archway';
    const cardBorderCss = isDiploma ? '4px double ' + pal.accent : '3px solid ' + pal.accent;
    const cardRadCss = isArch ? '130px 130px 36px 36px' : (isDiploma ? '24px' : '40px');
    bodyContent =
      '<div style="position:relative;z-index:3;flex:1;background:' + pal.cardBg + ';border:' + cardBorderCss + ';border-radius:' + cardRadCss + ';padding:24px 36px;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;text-align:center;gap:10px;">' +
        makeMascot(170) +
        '<div style="font-size:21px;font-weight:800;color:' + cardBodyInk + ';">' + esc(subStr) + '</div>' +
        '<h2 class="ab-editable"' + ce + ' style="margin:0;font-size:' + nameSz + 'px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + cardTitleInk + ';line-height:1.14;">' + esc(ctx.studentName) + '</h2>' +
        examMetaLine +
        deltaBadgeHtml +
        scorePlaqueHtml +
        '<p class="ab-editable"' + ce + ' style="margin:0;max-width:800px;font-size:24px;font-weight:700;color:' + cardBodyInk + ';line-height:1.56;">' + esc(praiseStr) + '</p>' +
      '</div>';
  }

  const html =
    '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;letter-spacing:0;font-family:Cairo,sans-serif;background:linear-gradient(155deg,' + pal.bg + ' 0%,' + pal.bg2 + ' 100%);color:' + outerTitleInk + ';padding:46px 52px 42px;display:flex;flex-direction:column;justify-content:space-between;gap:16px;overflow:hidden;">' +
    buildSafeFrameSvg(design.frame, pal, W, H) +
    mastheadHtml +
    bodyContent +
    footerHtml +
    '</div>';

  return { html, W, H };
}

// ==================== SMART EXAM-RESULT CARD SELECTION ENGINE ====================
export function smartSelectExamCard(ctx: ExamCardContext): {
  category: Exclude<AwardDesignFamily, 'all'>;
  designId: string;
  paletteId: string;
  mascotId: AwardMascotId;
  phrase: string;
  summary: string;
} {
  const cat = ctx.recommendedCategory;
  let pool = AWARD_DESIGNS_100.filter((d) => d.family === cat);
  if (!pool.length) pool = AWARD_DESIGNS_100.slice(0, 10);

  // Age/Level visual adaptation (L1 -> storybook_poster/growth_journey; L3 -> editorial_split/luxury_diploma)
  const levelPreferred =
    ctx.levelId === 'L1'
      ? pool.filter((d) => d.layout === 'storybook_poster' || d.layout === 'growth_journey')
      : ctx.levelId === 'L3'
        ? pool.filter((d) => d.layout === 'editorial_split' || d.layout === 'luxury_diploma' || d.layout === 'modern_bento')
        : pool;

  const finalPool = levelPreferred.length ? levelPreferred : pool;
  const pick = finalPool[Math.floor(Math.random() * finalPool.length)] || pool[0];
  const phrase = pickExamMotivationalPhrase(ctx);
  const deltaTxt =
    cat === 'improvement' && ctx.deltaPct && ctx.deltaPct > 0
      ? ' (تحسّن +' + ctx.deltaPct + '% عن السابق)'
      : '';

  return {
    category: cat,
    designId: pick.id,
    paletteId: pick.defaultPalette,
    mascotId: ctx.tier.autoMascot,
    phrase,
    summary: pick.name + ' • ' + ctx.tier.labelAr + deltaTxt
  };
}

export function smartMatchAwardCombo(
  pctRaw: number,
  examTitle: string,
  levelId?: string,
  resultObj?: StudentResult
): {
  designId: string;
  paletteId: string;
  mascotId: AwardMascotId;
  summary: string;
} {
  const r: StudentResult = resultObj || {
    submissionId: '',
    examId: '',
    examTitle: examTitle || 'اختبار',
    studentName: '',
    levelId,
    score: Math.round(Number(pctRaw) || 0),
    totalPoints: 100,
    percentage: Math.round(Number(pctRaw) || 0),
    gradeLabel: '',
    violations: 0,
    timeSpentSec: 0,
    submittedAt: new Date().toISOString(),
    review: []
  };
  const ctx = buildExamCardContext(r, appState.results, appState.exams);
  const s = smartSelectExamCard(ctx);
  return { designId: s.designId, paletteId: s.paletteId, mascotId: s.mascotId, summary: s.summary };
}

// ==================== STUDENT ACHIEVEMENT LOG (INDEXEDDB PERSISTENCE) ====================
export async function listStudentAchievementLog(studentNameFilter?: string): Promise<StudentAchievementEntry[]> {
  try {
    const rec = await idbGet<{ key: string; list?: StudentAchievementEntry[] }>('kv', ACHIEVEMENT_LOG_IDB_KEY);
    const list = Array.isArray(rec?.list) ? rec.list : [];
    if (!studentNameFilter) return list;
    const n = normAr(studentNameFilter);
    return list.filter((x) => normAr(x.studentName) === n);
  } catch (_) {
    return [];
  }
}

export async function saveAwardToAchievementLog(entry: Omit<StudentAchievementEntry, 'id' | 'savedAtIso'>): Promise<StudentAchievementEntry> {
  const full: StudentAchievementEntry = {
    ...entry,
    id: 'ACH_' + Date.now().toString(36),
    savedAtIso: new Date().toISOString()
  };
  const cur = await listStudentAchievementLog();
  const next = [full, ...cur].slice(0, 150);
  await idbPut('kv', { key: ACHIEVEMENT_LOG_IDB_KEY, list: next, updatedAt: Date.now() });
  return full;
}

// ==================== AI ASSISTANCE (STRICTLY GROUNDED TO REAL EXAM RESULT DB!) ====================
export async function generateAwardPraiseWithAI(params: {
  studentName: string;
  examTitle: string;
  subject?: string;
  score: number;
  totalPoints: number;
  percentage: number;
  deltaPct?: number | null;
  onProgress?: (m: string) => void;
}): Promise<string> {
  const tier = classifyExamResult(params.percentage);
  const fem = isFeminineArabicStudent(params.studentName);
  const deltaLine =
    typeof params.deltaPct === 'number' && params.deltaPct > 0
      ? '- مقدار التحسن عن الاختبار السابق: +' + params.deltaPct + ' نقطة مئوية\n'
      : '';
  const prompt =
    'أنت معلم عربي تربوي. اكتب عبارة تشجيعية لنتيجة اختبار فقط (8 إلى 15 كلمة بالعربية الفصيحة، إيجابية تحفظ كرامة الطالب وثقته بنفسه):\n' +
    '- اسم الطالب/ة: ' + params.studentName + (fem ? ' (مؤنث)' : ' (مذكر)') + '\n' +
    '- الاختبار: ' + params.examTitle + (params.subject ? ' (المادة: ' + params.subject + ')' : '') + '\n' +
    '- الدرجة الرسمية من قاعدة البيانات (ممنوع تغييرها أو اختلاق غيرها): ' + params.score + ' / ' + params.totalPoints + ' (' + params.percentage + '%)\n' +
    deltaLine +
    '- تصنيف النتيجة: ' + tier.labelAr + '\n' +
    'ممنوع تماماً استخدام أي وصف سلبي أو محرج أو مقارنات مسيئة بالآخرين، وركّز حصراً على نتيجة الاختبار ومقدار التحسّن والمحاولة. أرجع العبارة فقط بلا علامات تنصيص.';
  const res = await callGeminiSmart([{ text: prompt }], {
    isJson: false,
    maxTokens: 150,
    temperature: 0.4,
    timeoutMs: 25000,
    onProgress: params.onProgress
  });
  return res.text.trim().replace(/^["«']+|["»']+$/g, '');
}

export async function generateAwardMascotWithAI(params: {
  mascotId: AwardMascotId;
  percentage: number;
  examTitle: string;
  onProgress?: (m: string) => void;
}): Promise<{ dataUrl: string; provider: string }> {
  const tier = classifyExamResult(params.percentage);
  const effId: Exclude<AwardMascotId, 'auto'> = params.mascotId === 'auto' ? tier.autoMascot : params.mascotId;
  const mObj = AWARD_MASCOTS_16.find((m) => m.id === effId) || AWARD_MASCOTS_16[1];
  const prompt =
    'Pixar and Disney 3D animated studio character illustration, ' +
    mObj.aiSubject + ', ' +
    tier.aiScenePrompt + ', ' +
    'centered square portrait composition, warm joyful vibrant colors, soft cinematic studio lighting, ultra-crisp 8k render, family-safe modest educational atmosphere, ZERO text, ZERO letters, ZERO numbers, ZERO watermarks, ZERO logos';
  const out = await generateImageWithGemini(prompt, params.onProgress, '1:1');
  return { dataUrl: out.dataUrl, provider: out.provider };
}

export { CARD_PALETTES_100 };
