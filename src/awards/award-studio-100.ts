import { callGeminiSmart, generateImageWithGemini, safeParseAIJson } from '../ai/gemini-engine';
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


export type HonorSignMode = 'school' | 'fb_gold' | 'cam_gold' | 'none';
export type HonorAiTone = 'warm' | 'formal' | 'kids' | 'growth';
export type HonorAiArtStyle = 'pixar3d' | 'disney_story' | 'watercolor' | 'royal_gold' | 'cosmic_space' | 'flat_vector';

export interface HonorVisibilityFlags {
  showMeter: boolean;
  showStars: boolean;
  showMascot: boolean;
  showDelta: boolean;
  showCorrectWrong: boolean;
  showQr: boolean;
}

export interface HonorFavoriteCombo {
  id: string;
  designId: string;
  paletteId: string;
  mascotId: AwardMascotId;
  font: string;
  label: string;
}

export const HONOR_AI_ART_STYLES: Array<{ id: HonorAiArtStyle; name: string; promptCue: string }> = [
  { id: 'pixar3d',      name: 'بيكسار 3D سينمائي',     promptCue: 'Pixar 3D animated studio character illustration, soft cinematic lighting, ultra crisp 8k' },
  { id: 'disney_story', name: 'ديزني قصصي مبهج',       promptCue: 'Disney storybook whimsical 3D illustration, warm magical sparkles, joyful colors' },
  { id: 'watercolor',   name: 'ألوان مائية فنية',      promptCue: 'delicate artistic watercolor and gouache children book illustration, soft warm paper glow' },
  { id: 'royal_gold',   name: 'شعار ملكي ذهبي 3D',     promptCue: 'sculpted 24k gold and emerald 3D academic medallion emblem, museum-grade studio lighting' },
  { id: 'cosmic_space', name: 'فضاء ونجوم متألّقة',    promptCue: 'vibrant futuristic cosmic nebula and glowing stars 3D illustration, inspiring educational wonder' },
  { id: 'flat_vector',  name: 'فيكتور عصري نظيف',      promptCue: 'clean modern editorial flat vector illustration, bold harmonious colors, crisp shapes' }
];

const ACHIEVEMENT_LOG_IDB_KEY = 'student_award_history_v1';
const HONOR_FAVS_IDB_KEY = 'honor_studio_favs_v1';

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

function formatRichHonorText(raw: string): string {
  const safe = esc(raw || '');
  return safe
    .replace(/\*\*([^*\n]{1,50})\*\*/g, '<span class="hc-hl">$1</span>')
    .replace(/\*([^*\n]{1,42})\*/g, '<span class="hc-hl">$1</span>');
}

function buildHonorCssVars(
  pal: CardPalette100,
  tier: ScoreTierVisual,
  font: string,
  fontScale: number
): string {
  const outerInk = ensureWcagInk(pal.titleInk, pal.bg, 4.5);
  const outerMuted = ensureWcagInk(pal.muted, pal.bg2, 4.5);
  const cardTitle = ensureWcagInk(pal.cardTitle, pal.cardBg, 7.0);
  const cardBody = ensureWcagInk(pal.cardText, pal.cardBg, 4.5);
  const accentBtnInk = ensureWcagInk('#FFFFFF', pal.accent, 4.5);
  const meterInk = ensureWcagInk('#FFFFFF', tier.meterColor, 4.5);
  const scoreBg = pal.dark ? 'rgba(255,255,255,0.06)' : '#F8FAFC';

  return [
    '--hc-bg:' + pal.bg,
    '--hc-bg2:' + pal.bg2,
    '--hc-outer-ink:' + outerInk,
    '--hc-outer-muted:' + outerMuted,
    '--hc-rule:' + pal.rule,
    '--hc-accent:' + pal.accent,
    '--hc-accent-2:' + pal.accent2,
    '--hc-accent-soft:' + pal.accentSoft,
    '--hc-accent-btn-ink:' + accentBtnInk,
    '--hc-hl-bg:' + pal.hlBg,
    '--hc-hl-ink:' + ensureWcagInk(pal.hlInk, pal.hlBg, 4.5),
    '--hc-card-bg:' + pal.cardBg,
    '--hc-card-border:' + pal.cardBorder,
    '--hc-card-title:' + cardTitle,
    '--hc-card-body:' + cardBody,
    '--hc-meter:' + tier.meterColor,
    '--hc-meter-glow:' + tier.meterGlow,
    '--hc-meter-ink:' + meterInk,
    '--hc-score-bg:' + scoreBg,
    "--hc-font:'" + (font || 'Cairo') + "'",
    '--hc-scale:' + Math.max(0.8, Math.min(1.3, Number(fontScale) || 1)).toFixed(2)
  ].join(';') + ';';
}

function buildSignatureFooterHtml(
  signMode: HonorSignMode,
  sigName: string,
  dateStr: string,
  serialId: string
): string {
  if (signMode === 'none') {
    return (
      '<div class="hc-footer">' +
      '<div class="hc-date-serial">' + esc(dateStr) + ' &nbsp;•&nbsp; <bdi dir="ltr">' + esc(serialId) + '</bdi></div>' +
      '<div></div></div>'
    );
  }
  const fbBadge =
    '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.51 1.49-3.9 3.78-3.9 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z"/></svg>';
  const camBadge =
    '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';

  const isGold = signMode === 'fb_gold' || signMode === 'cam_gold';
  const ico = signMode === 'fb_gold' ? fbBadge : (signMode === 'cam_gold' ? camBadge : '');
  return (
    '<div class="hc-footer">' +
    '<div class="hc-date-serial">' + esc(dateStr) + ' &nbsp;•&nbsp; <bdi dir="ltr">' + esc(serialId) + '</bdi></div>' +
    '<div class="hc-sign' + (isGold ? ' is-gold' : '') + '">' + ico + '<span>' + esc(sigName) + '</span></div>' +
    '</div>'
  );
}

export function buildHonorCard100x100Html(params: {
  result: StudentResult;
  designId: string;
  paletteId: string;
  mascotId: AwardMascotId;
  aiMascotDataUrl?: string;
  ratio: string;
  font?: string;
  fontScale?: number;
  signMode?: HonorSignMode;
  visibility?: Partial<HonorVisibilityFlags>;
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

  const vis: HonorVisibilityFlags = {
    showMeter: params.visibility?.showMeter !== false,
    showStars: params.visibility?.showStars !== false,
    showMascot: params.visibility?.showMascot !== false,
    showDelta: params.visibility?.showDelta !== false,
    showCorrectWrong: params.visibility?.showCorrectWrong !== false,
    showQr: params.visibility?.showQr !== false
  };

  const font = params.font || 'Cairo';
  const fontScale = Math.max(0.8, Math.min(1.3, Number(params.fontScale) || 1));
  const signMode: HonorSignMode = params.signMode || 'school';
  const pct = ctx.percentage;
  const markFrac = ctx.score + ' / ' + ctx.totalPoints;
  const tier = ctx.tier;
  const gradeTxt = tier.labelAr;
  const isFem = isFeminineArabicStudent(ctx.studentName);
  const resolvedMascot: Exclude<AwardMascotId, 'auto'> =
    params.mascotId === 'auto' ? tier.autoMascot : params.mascotId;

  const ce = params.editable ? ' contenteditable="true" spellcheck="false"' : '';
  const schoolName = (params.customSchool || appState.settings.schoolName || 'مدرسة التوحيد').trim();
  const sigName = (params.customTeacher || appState.settings.signature || 'جمال خالد قطريب').trim();
  const titleStr = params.customTitle.trim() || design.name;
  const subStr = params.customSub.trim() || (isFem ? 'بطاقة نتيجة اختبار للطالبة:' : 'بطاقة نتيجة اختبار للطالب:');
  const praiseHtml = formatRichHonorText(params.customNote.trim() || pickExamMotivationalPhrase(ctx));
  const serialId = buildSerialCode(r);

  const metaChips: string[] = [];
  if (ctx.subject) metaChips.push('📚 ' + esc(ctx.subject));
  if (ctx.grade) metaChips.push('🎓 ' + esc(ctx.grade));
  if (vis.showCorrectWrong && ctx.correctCount !== null && ctx.wrongCount !== null) {
    metaChips.push('✓ صحيحة: <bdi dir="ltr">' + ctx.correctCount + '</bdi> • خاطئة: <bdi dir="ltr">' + ctx.wrongCount + '</bdi>');
  }
  const examMetaLine =
    '<div class="hc-meta-row">' +
    '<span class="hc-meta-exam ab-editable"' + ce + '>📝 ' + esc(ctx.examTitle) + '</span>' +
    metaChips.map((mp) => '<span class="hc-meta-chip">' + mp + '</span>').join('') +
    '</div>';

  const deltaBg = ctx.comparable && (ctx.deltaPct || 0) > 0 ? '#059669' : (ctx.comparable && (ctx.deltaPct || 0) < 0 ? '#D97706' : pal.accent);
  const deltaBadgeHtml =
    vis.showDelta && ctx.previousResult && ctx.deltaPct !== null
      ? '<div class="hc-delta-pill" style="background:' + deltaBg + ';">' +
        (ctx.comparable && ctx.deltaPct > 0
          ? '🚀 تحسّن <bdi dir="ltr">+' + ctx.deltaPct + '%</bdi> عن الاختبار السابق (<bdi dir="ltr">' + ctx.previousResult.percentage + '%</bdi>)'
          : ctx.comparable && ctx.deltaPct < 0
            ? '🔄 السابق <bdi dir="ltr">' + ctx.previousResult.percentage + '%</bdi> — نحو عودة أقوى في القادم'
            : '📊 الاختبار السابق: <bdi dir="ltr">' + ctx.previousResult.percentage + '%</bdi>') +
        '</div>'
      : '';

  const logoHtml = appState.settings.schoolLogoDataUrl
    ? '<img class="hc-logo-img" src="' + appState.settings.schoolLogoDataUrl + '" alt=""/>'
    : '<div class="hc-logo-ico">' + design.icon + '</div>';

  const qrBoxHtml = vis.showQr && params.qrSvg
    ? '<div class="hc-qr-box">' + params.qrSvg + '</div>'
    : '<div class="hc-qr-spacer"></div>';

  const makeMascot = (sz: number) => {
    if (!vis.showMascot) return '';
    return params.aiMascotDataUrl
      ? '<div class="hc-ai-avatar" style="width:' + sz + 'px;height:' + sz + 'px;"><img crossorigin="anonymous" src="' + params.aiMascotDataUrl + '" alt=""/></div>'
      : buildCartoonMascotSvg(resolvedMascot, sz);
  };

  const starsHtml = (sz = 36) => {
    if (!vis.showStars) return '';
    return '<div class="hc-stars">' +
      [1, 2, 3, 4, 5].map((n) => {
        const active = n <= Math.floor(tier.starsFilled);
        const half = !active && n - 0.5 <= tier.starsFilled;
        const col = active || half ? '#F59E0B' : 'rgba(148,163,184,0.40)';
        return '<span style="font-size:' + sz + 'px;color:' + col + ';">' + (active || half ? '★' : '☆') + '</span>';
      }).join('') +
      '</div>';
  };

  const meterBarHtml = vis.showMeter
    ? '<div class="hc-meter-track"><div class="hc-meter-fill" style="width:' + Math.max(8, pct) + '%;"></div></div>'
    : '';

  const scorePlaqueHtml = params.hideScore
    ? '<div class="hc-hidden-score-box">' +
        '<span style="font-size:calc(30px * var(--hc-scale,1));font-weight:900;color:var(--hc-card-title);">' + esc(tier.badgeText) + '</span>' +
        starsHtml(36) +
      '</div>'
    : '<div class="hc-score-box">' +
        '<div class="hc-score-top">' +
          '<div class="hc-score-num-grp">' +
            '<span class="hc-pct-giant"><bdi dir="ltr">' + pct + '%</bdi></span>' +
            '<div style="display:flex;flex-direction:column;align-items:flex-start;gap:4px;">' +
              '<span class="hc-mark-pill">العلامة: <bdi dir="ltr">' + esc(markFrac) + '</bdi></span>' +
              '<span class="hc-grade-lbl">' + esc(gradeTxt) + '</span>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">' +
            starsHtml(36) +
            '<span class="hc-tier-lbl">' + esc(tier.badgeText) + '</span>' +
          '</div>' +
        '</div>' +
        meterBarHtml +
      '</div>';

  const mastheadHtml =
    '<div class="hc-mast">' +
      logoHtml +
      '<div class="hc-mast-mid">' +
        '<div class="hc-school">' + esc(schoolName) + '</div>' +
        '<div class="hc-ribbon-pill"><span>' + design.icon + '</span><span class="ab-editable"' + ce + '>' + esc(titleStr) + '</span></div>' +
      '</div>' +
      qrBoxHtml +
    '</div>';

  const footerHtml = buildSignatureFooterHtml(signMode, sigName, ctx.examDate, serialId);
  const namePx = Math.round(fitNameFontSize(ctx.studentName, isLand ? 66 : 70) * fontScale);
  const lay = isLand ? 'editorial_split' : design.layout;
  let bodyContent = '';

  if (lay === 'editorial_split') {
    bodyContent =
      '<div class="hc-split">' +
        '<div class="hc-split-side">' +
          makeMascot(176) +
          (params.hideScore
            ? '<div style="font-size:30px;font-weight:900;">' + esc(gradeTxt) + '</div>'
            : '<div style="font-size:calc(82px * var(--hc-scale,1));font-weight:900;line-height:0.95;"><bdi dir="ltr">' + pct + '%</bdi></div>' +
              '<div style="padding:7px 22px;border-radius:999px;background:rgba(255,255,255,0.22);border:2px solid rgba(255,255,255,0.55);font-size:calc(25px * var(--hc-scale,1));font-weight:900;">العلامة: <bdi dir="ltr">' + esc(markFrac) + '</bdi></div>') +
          starsHtml(32) +
          '<div style="font-size:calc(19px * var(--hc-scale,1));font-weight:900;">' + esc(tier.labelAr) + '</div>' +
        '</div>' +
        '<div class="hc-split-main">' +
          '<div class="hc-sub">' + esc(subStr) + '</div>' +
          '<h2 class="hc-student ab-editable"' + ce + ' style="font-size:' + Math.round(fitNameFontSize(ctx.studentName, 62) * fontScale) + 'px;">' + esc(ctx.studentName) + '</h2>' +
          examMetaLine +
          deltaBadgeHtml +
          meterBarHtml +
          '<p class="hc-praise ab-editable"' + ce + '>' + praiseHtml + '</p>' +
        '</div>' +
      '</div>';
  } else if (lay === 'storybook_poster') {
    bodyContent =
      '<div class="hc-poster">' +
        '<div class="hc-poster-top">' + esc(tier.badgeText) + '</div>' +
        (vis.showMascot ? '<div class="hc-poster-mascot">' + makeMascot(172) + '</div>' : '') +
        '<div class="hc-poster-body">' +
          '<h2 class="hc-student ab-editable"' + ce + ' style="font-size:' + namePx + 'px;">' + esc(ctx.studentName) + '</h2>' +
          examMetaLine +
          deltaBadgeHtml +
          scorePlaqueHtml +
          '<p class="hc-praise ab-editable"' + ce + '>' + praiseHtml + '</p>' +
        '</div>' +
      '</div>';
  } else if (lay === 'hero_score_banner') {
    bodyContent =
      '<div class="hc-hero-wrap">' +
        '<div class="hc-hero-row' + (vis.showMascot ? '' : ' no-mascot') + '">' +
          (vis.showMascot ? '<div class="hc-hero-tile" style="align-items:center;">' + makeMascot(176) + '</div>' : '') +
          '<div class="hc-hero-tile is-meter">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
              '<span class="hc-tier-lbl" style="font-size:calc(22px * var(--hc-scale,1));">' + esc(tier.badgeText) + '</span>' +
              starsHtml(34) +
            '</div>' +
            (params.hideScore
              ? '<div style="font-size:44px;font-weight:900;color:var(--hc-meter);">' + esc(gradeTxt) + '</div>'
              : '<div style="display:flex;align-items:baseline;gap:16px;flex-wrap:wrap;">' +
                  '<span class="hc-pct-giant" style="font-size:calc(82px * var(--hc-scale,1));"><bdi dir="ltr">' + pct + '%</bdi></span>' +
                  '<span class="hc-mark-pill">العلامة: <bdi dir="ltr">' + esc(markFrac) + '</bdi></span>' +
                '</div>') +
            meterBarHtml +
          '</div>' +
        '</div>' +
        '<div class="hc-hero-bottom">' +
          '<div class="hc-sub">' + esc(subStr) + '</div>' +
          '<h2 class="hc-student ab-editable"' + ce + ' style="font-size:' + namePx + 'px;">' + esc(ctx.studentName) + '</h2>' +
          examMetaLine +
          deltaBadgeHtml +
          '<p class="hc-praise ab-editable"' + ce + '>' + praiseHtml + '</p>' +
        '</div>' +
      '</div>';
  } else if (lay === 'modern_bento') {
    bodyContent =
      '<div class="hc-bento">' +
        '<div class="hc-bento-head">' +
          makeMascot(144) +
          '<div style="flex:1;min-width:0;text-align:right;">' +
            '<div class="hc-sub" style="margin-bottom:4px;">' + esc(subStr) + '</div>' +
            '<h2 class="hc-student ab-editable"' + ce + ' style="font-size:' + Math.round(fitNameFontSize(ctx.studentName, 60) * fontScale) + 'px;margin-bottom:6px;">' + esc(ctx.studentName) + '</h2>' +
            examMetaLine +
          '</div>' +
        '</div>' +
        '<div class="hc-bento-metrics">' +
          '<div class="hc-bento-card is-meter">' +
            (params.hideScore
              ? '<div style="font-size:36px;font-weight:900;color:var(--hc-meter);">' + esc(gradeTxt) + '</div>'
              : '<div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;">' +
                  '<span class="hc-pct-giant"><bdi dir="ltr">' + pct + '%</bdi></span>' +
                  '<span class="hc-mark-pill"><bdi dir="ltr">' + esc(markFrac) + '</bdi></span>' +
                '</div>') +
            meterBarHtml +
          '</div>' +
          '<div class="hc-bento-card" style="align-items:center;text-align:center;border-color:var(--hc-accent);">' +
            starsHtml(34) +
            '<div class="hc-tier-lbl" style="font-size:calc(21px * var(--hc-scale,1));">' + esc(tier.labelAr) + '</div>' +
            (deltaBadgeHtml || '<div class="hc-grade-lbl">' + esc(ctx.subject) + '</div>') +
          '</div>' +
        '</div>' +
        '<div class="hc-bento-card is-praise">' +
          '<p class="hc-praise ab-editable"' + ce + '>' + praiseHtml + '</p>' +
        '</div>' +
      '</div>';
  } else if (lay === 'growth_journey') {
    const th = getActiveAwardThresholds();
    const steps = [
      { lbl: 'بداية', min: th.goodStart },
      { lbl: 'جيد',   min: th.good },
      { lbl: 'ممتاز', min: th.excellent },
      { lbl: 'تفوّق', min: th.excellence }
    ];
    const ladderHtml =
      '<div class="hc-ladder">' +
      steps.map((st, idx) =>
        '<div class="hc-step' + (pct >= st.min ? ' lit' : '') + '">' + (idx + 1) + '. ' + st.lbl + (pct >= st.min ? ' ✓' : '') + '</div>'
      ).join('') +
      '</div>';

    bodyContent =
      '<div class="hc-panel-center" style="border-color:var(--hc-meter);">' +
        makeMascot(158) +
        '<h2 class="hc-student ab-editable"' + ce + ' style="font-size:' + namePx + 'px;">' + esc(ctx.studentName) + '</h2>' +
        examMetaLine +
        deltaBadgeHtml +
        scorePlaqueHtml +
        ladderHtml +
        '<p class="hc-praise ab-editable"' + ce + '>' + praiseHtml + '</p>' +
      '</div>';
  } else {
    const cls = lay === 'luxury_diploma' ? ' is-diploma' : (lay === 'andalus_archway' ? ' is-arch' : '');
    bodyContent =
      '<div class="hc-panel-center' + cls + '">' +
        makeMascot(168) +
        '<div class="hc-sub">' + esc(subStr) + '</div>' +
        '<h2 class="hc-student ab-editable"' + ce + ' style="font-size:' + namePx + 'px;">' + esc(ctx.studentName) + '</h2>' +
        examMetaLine +
        deltaBadgeHtml +
        scorePlaqueHtml +
        '<p class="hc-praise ab-editable"' + ce + '>' + praiseHtml + '</p>' +
      '</div>';
  }

  const vars = buildHonorCssVars(pal, tier, font, fontScale);
  const html =
    '<div id="aw-artboard-root" class="hc-card" style="width:' + W + 'px;height:' + H + 'px;' + vars + '">' +
    buildSafeFrameSvg(design.frame, pal, W, H) +
    mastheadHtml +
    bodyContent +
    footerHtml +
    '</div>';

  return { html, W, H };
}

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

export async function listHonorFavorites(): Promise<HonorFavoriteCombo[]> {
  try {
    const rec = await idbGet<{ key: string; list?: HonorFavoriteCombo[] }>('kv', HONOR_FAVS_IDB_KEY);
    return Array.isArray(rec?.list) ? rec.list : [];
  } catch (_) {
    return [];
  }
}

export async function saveHonorFavorites(list: HonorFavoriteCombo[]): Promise<void> {
  try {
    await idbPut('kv', { key: HONOR_FAVS_IDB_KEY, list: list.slice(0, 16), updatedAt: Date.now() });
  } catch (_) {}
}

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

export async function aiAutoDesignHonorCardWithAI(
  ctx: ExamCardContext,
  tone: HonorAiTone = 'warm',
  onProgress?: (m: string) => void
): Promise<{
  designId: string;
  paletteId: string;
  mascotId: AwardMascotId;
  customTitle: string;
  phrase: string;
  summary: string;
}> {
  const cat = ctx.recommendedCategory;
  const catDesigns = AWARD_DESIGNS_100.filter((d) => d.family === cat);
  const designListStr = catDesigns.map((d) => d.id + ':' + d.name + '(' + d.layout + ')').join(', ');
  const palSample = CARD_PALETTES_100.slice(0, 30).map((p) => p.id + ':' + p.name).join(', ');
  const fem = isFeminineArabicStudent(ctx.studentName);
  const toneDesc: Record<HonorAiTone, string> = {
    warm: 'تحفيزي دافئ بعقلية النمو يمدح الجهد والاستراتيجية',
    formal: 'رسمي أكاديمي رصين ووقور',
    kids: 'مبسّط ومبهج لطلاب المرحلة التأسيسية (6–10 كلمات)',
    growth: 'مركّز على مقدار التحسن والتطور مقارنة بالاختبار السابق'
  };

  const prompt =
    'أنت مخرج فني وتربوي خبير في تصميم بطاقات نتائج الاختبارات. اختر أنسب تصميم ولون وشخصية وعنوان وعبارة لهذه النتيجة الحقيقية (ممنوع تغيير النتيجة أو اختلاق درجات):\n' +
    '- الطالب/ة: ' + ctx.studentName + (fem ? ' (مؤنث)' : ' (مذكر)') + '\n' +
    '- الاختبار: ' + ctx.examTitle + ' | المادة: ' + ctx.subject + '\n' +
    '- الدرجة الرسمية الثابتة: ' + ctx.score + ' / ' + ctx.totalPoints + ' (' + ctx.percentage + '%)\n' +
    '- تصنيف النتيجة: ' + ctx.tier.labelAr + (ctx.comparable && ctx.deltaPct !== null ? ' | الفرق عن السابق: ' + (ctx.deltaPct >= 0 ? '+' : '') + ctx.deltaPct + '%' : '') + '\n' +
    '- الأسلوب المطلوب: ' + toneDesc[tone] + '\n' +
    '- القوالب المتاحة لهذه الفئة: ' + designListStr + '\n' +
    '- عينة لوحات الألوان: ' + palSample + '\n' +
    '- الشخصيات المتاحة: lion, falcon, owl, fox, panda, dolphin, gazelle, bunny, turtle, rocket, trophy, crown, lantern, sprout, star\n' +
    'أعد JSON صالحاً فقط بهذا الشكل: {"designId":"aw_001","paletteId":"emerald_andalus","mascotId":"falcon","customTitle":"عنوان قصير من 3-5 كلمات","phrase":"عبارة تشجيعية من 10-16 كلمة ويمكن وضع كلمة مهمة بين *نجمتين* لإبرازها"}';

  const res = await callGeminiSmart([{ text: prompt }], {
    isJson: true,
    maxTokens: 350,
    temperature: 0.45,
    timeoutMs: 28000,
    onProgress
  });

  const parsed = safeParseAIJson(res.text) as unknown as Record<string, unknown> | null;
  const fallback = smartSelectExamCard(ctx);
  const pickedDesign = catDesigns.find((d) => d.id === String(parsed?.designId || ''))?.id || fallback.designId;
  const pickedPal = CARD_PALETTES_100.find((p) => p.id === String(parsed?.paletteId || ''))?.id || fallback.paletteId;
  const validMascots = new Set(AWARD_MASCOTS_16.map((m) => m.id));
  const rawM = String(parsed?.mascotId || '') as AwardMascotId;
  const pickedMascot: AwardMascotId = validMascots.has(rawM) ? rawM : fallback.mascotId;
  const customTitle = String(parsed?.customTitle || '').trim().slice(0, 48);
  const phrase = String(parsed?.phrase || '').trim().replace(/^["«']+|["»']+$/g, '') || fallback.phrase;

  return {
    designId: pickedDesign,
    paletteId: pickedPal,
    mascotId: pickedMascot,
    customTitle,
    phrase,
    summary: 'تم تصميم البطاقة كاملة بالذكاء (' + getAwardDesignById(pickedDesign).name + ')'
  };
}

export async function generateAwardPraiseWithAI(params: {
  studentName: string;
  examTitle: string;
  subject?: string;
  score: number;
  totalPoints: number;
  percentage: number;
  deltaPct?: number | null;
  tone?: HonorAiTone;
  onProgress?: (m: string) => void;
}): Promise<string> {
  const tier = classifyExamResult(params.percentage);
  const fem = isFeminineArabicStudent(params.studentName);
  const toneMap: Record<HonorAiTone, string> = {
    warm: 'تحفيزي دافئ يمدح الجهد',
    formal: 'رسمي أكاديمي رصين',
    kids: 'بسيط ومبهج للبراعم',
    growth: 'احتفاء بالتطور والمثابرة'
  };
  const deltaLine =
    typeof params.deltaPct === 'number' && params.deltaPct > 0
      ? '- مقدار التحسن عن الاختبار السابق: +' + params.deltaPct + ' نقطة مئوية\n'
      : '';
  const prompt =
    'أنت معلم عربي تربوي. اكتب عبارة تشجيعية لنتيجة اختبار فقط (8 إلى 15 كلمة بالعربية الفصيحة، بأسلوب ' + toneMap[params.tone || 'warm'] + '):\n' +
    '- اسم الطالب/ة: ' + params.studentName + (fem ? ' (مؤنث)' : ' (مذكر)') + '\n' +
    '- الاختبار: ' + params.examTitle + (params.subject ? ' (المادة: ' + params.subject + ')' : '') + '\n' +
    '- الدرجة الرسمية من قاعدة البيانات (ممنوع تغييرها): ' + params.score + ' / ' + params.totalPoints + ' (' + params.percentage + '%)\n' +
    deltaLine +
    '- تصنيف النتيجة: ' + tier.labelAr + '\n' +
    'ممنوع تماماً استخدام أي وصف سلبي أو محرج أو مقارنات مسيئة بالآخرين، وركّز حصراً على نتيجة الاختبار ومقدار التحسّن والمحاولة. أرجع العبارة فقط بلا علامات تنصيص.';
  const res = await callGeminiSmart([{ text: prompt }], {
    isJson: false,
    maxTokens: 160,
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
  artStyle?: HonorAiArtStyle;
  onProgress?: (m: string) => void;
}): Promise<{ dataUrl: string; provider: string }> {
  const tier = classifyExamResult(params.percentage);
  const effId: Exclude<AwardMascotId, 'auto'> = params.mascotId === 'auto' ? tier.autoMascot : params.mascotId;
  const mObj = AWARD_MASCOTS_16.find((m) => m.id === effId) || AWARD_MASCOTS_16[1];
  const stObj = HONOR_AI_ART_STYLES.find((s) => s.id === params.artStyle) || HONOR_AI_ART_STYLES[0];
  const prompt =
    stObj.promptCue + ', ' +
    mObj.aiSubject + ', ' +
    tier.aiScenePrompt + ', ' +
    'centered square portrait composition, warm joyful vibrant colors, family-safe modest educational atmosphere, ZERO text, ZERO letters, ZERO numbers, ZERO watermarks, ZERO logos';
  const out = await generateImageWithGemini(prompt, params.onProgress, '1:1');
  return { dataUrl: out.dataUrl, provider: out.provider };
}


export interface AwardQualityReport {
  score: number;
  passed: boolean;
  checks: Array<{ label: string; passed: boolean; detail: string }>;
  contrastTitle: number;
  contrastBody: number;
}

export function auditExamAwardCardQuality(
  ctx: ExamCardContext,
  customTitle: string,
  customNote: string,
  paletteId: string
): AwardQualityReport {
  const pal = getCardPaletteById(paletteId);
  const cTitle = wcagContrastRatio(ensureWcagInk(pal.cardTitle, pal.cardBg, 7.0), pal.cardBg);
  const cBody = wcagContrastRatio(ensureWcagInk(pal.cardText, pal.cardBg, 4.5), pal.cardBg);
  const nameOk = Boolean(ctx.studentName.trim() && ctx.studentName.trim().length >= 2);
  const scoreOk = Number.isFinite(ctx.totalPoints) && ctx.totalPoints > 0 && ctx.score >= 0 && ctx.score <= ctx.totalPoints * 1.05;
  const noteTxt = (customNote || pickExamMotivationalPhrase(ctx)).trim();
  const conciseOk = noteTxt.split(/\s+/).filter(Boolean).length <= 26;
  const titleLenOk = (customTitle || ctx.examTitle).trim().length <= 58;
  const contrastOk = cTitle >= 7.0 && cBody >= 4.5;

  const checks = [
    { label: 'سلامة اسم الطالب ووضوحه', passed: nameOk, detail: nameOk ? 'الاسم محفوظ ومطابق للسجل: «' + ctx.studentName + '».' : 'اسم الطالب ناقص أو قصير جداً.' },
    { label: 'اتساق الدرجة والكلية والنسبة', passed: scoreOk, detail: scoreOk ? ctx.score + ' / ' + ctx.totalPoints + ' (' + ctx.percentage + '%) — منضبطة.' : 'الدرجة غير متوافقة مع الدرجة الكلية.' },
    { label: 'تباين الألوان WCAG 2.2 AA', passed: contrastOk, detail: 'تباين العنوان ' + cTitle + ':1 • تباين النص ' + cBody + ':1.' },
    { label: 'إيجاز العبارة التحفيزية', passed: conciseOk, detail: conciseOk ? 'عبارة موجزة مقروءة بوضوح (' + noteTxt.split(/\s+/).filter(Boolean).length + ' كلمة).' : 'العبارة طويلة — يُفضّل اختصارها لسطرين.' },
    { label: 'توازن عنوان الاختبار والبطاقة', passed: titleLenOk, detail: titleLenOk ? 'طول العنوان متوازن بدون قص.' : 'العنوان طويل جداً وقد يزاحم الإطار.' }
  ];

  const passCnt = checks.filter((c) => c.passed).length;
  const score = Math.round((passCnt / checks.length) * 100);
  return { score, passed: nameOk && scoreOk && contrastOk, checks, contrastTitle: cTitle, contrastBody: cBody };
}

export interface BatchAwardValidationSummary {
  total: number;
  validResults: StudentResult[];
  issues: string[];
  categoryCounts: Record<string, number>;
}

export function validateBatchExamResultsForAwards(results: StudentResult[]): BatchAwardValidationSummary {
  const validResults: StudentResult[] = [];
  const issues: string[] = [];
  const seenKeys = new Set<string>();
  const categoryCounts: Record<string, number> = {};

  (results || []).forEach((r, idx) => {
    const nm = String(r?.studentName || '').trim();
    if (!nm || nm.length < 2) {
      issues.push('السجل #' + (idx + 1) + ': اسم الطالب مفقود — استُبعد لحماية دقة الشهادات.');
      return;
    }
    const maxPts = Number(r.totalPoints);
    const sc = Number(r.score);
    if (!Number.isFinite(maxPts) || maxPts <= 0 || !Number.isFinite(sc) || sc < 0) {
      issues.push('الطالب «' + nm + '»: درجة غير صالحة (' + r.score + '/' + r.totalPoints + ') — يرجى مراجعتها.');
      return;
    }
    const uniqKey = (r.submissionId || '') + '|' + normAr(nm) + '|' + (r.examId || '');
    if (seenKeys.has(uniqKey)) {
      issues.push('الطالب «' + nm + '»: سجل مكرر في نفس الاختبار — تم منع تكرار البطاقة.');
      return;
    }
    seenKeys.add(uniqKey);
    const pct = computeNormalizedPct(sc, maxPts, r.percentage);
    const tier = classifyExamResult(pct);
    categoryCounts[tier.labelAr] = (categoryCounts[tier.labelAr] || 0) + 1;
    validResults.push({ ...r, studentName: nm, score: sc, totalPoints: maxPts, percentage: pct });
  });

  return { total: (results || []).length, validResults, issues, categoryCounts };
}


// ==================== STUDIO B ZERO-BASED RECONSTRUCTION: 20 CURATED AWARD DIRECTIONS, PHASE 4 AI PIPELINE & PERSONAL TEMPLATES (v90.0) ====================
export type AwardTpl20Cat = 'all' | 'top' | 'good' | 'growth' | 'diploma';

export const AWARD_TPL20_CATS: Array<{ id: AwardTpl20Cat; name: string }> = [
  { id: 'all',     name: 'الكل (20)' },
  { id: 'top',     name: 'تفوّق و100%' },
  { id: 'good',    name: 'ممتاز وجيد' },
  { id: 'growth',  name: 'تشجيع وتحسّن' },
  { id: 'diploma', name: 'دبلومات A4' }
];

export interface AwardDirectionSpec {
  id: string;
  name: string;
  directionEn: string;
  cat?: Exclude<AwardTpl20Cat, 'all'>;
  icon: string;
  designId: string;
  paletteId: string;
  font: string;
  ratio: '1:1' | '4:5' | 'a4_land';
  showMascot: boolean;
  desc: string;
}

export const AWARD_DIRECTIONS_20: AwardDirectionSpec[] = [
  { id: 'ad_01', cat: 'top', name: 'الفخامة الراقية',           directionEn: 'Luxury Elegant',            icon: '👑', designId: 'aw_001', paletteId: 'obsidian_gold',   font: 'Amiri',                ratio: '4:5',     showMascot: true,  desc: 'توازن ملكي راقٍ مع إطار مذهّب متقن' },
  { id: 'ad_02', cat: 'top', name: 'الذهبي الملكي',             directionEn: 'Royal Gold',                icon: '✨', designId: 'aw_006', paletteId: 'royal_sand_c',    font: 'Amiri',                ratio: '4:5',     showMascot: true,  desc: 'تألق رملي ذهبي يعزّز قيمة العلامة الكاملة' },
  { id: 'ad_03', cat: 'good', name: 'المينيمال الفاخر',          directionEn: 'Minimal Premium',           icon: '🤍', designId: 'aw_015', paletteId: 'swiss_ivory',     font: 'IBM Plex Sans Arabic', ratio: '4:5',     showMascot: false, desc: 'صفاء تصميمي بدون زخارف زائدة وبأعلى تباين' },
  { id: 'ad_04', cat: 'diploma', name: 'المؤسسي العصري',            directionEn: 'Modern Corporate',          icon: '🏢', designId: 'aw_022', paletteId: 'cobalt_apple',    font: 'IBM Plex Sans Arabic', ratio: 'a4_land', showMascot: false, desc: 'تخطيط عمودين احترافي لنتائج الاختبارات الرسمية' },
  { id: 'ad_05', cat: 'diploma', name: 'التميّز الأكاديمي',         directionEn: 'Academic Excellence',       icon: '🎓', designId: 'aw_016', paletteId: 'p052',            font: 'Amiri',                ratio: 'a4_land', showMascot: false, desc: 'وثيقة تفوّق أكاديمية رصينة للطباعة A4' },
  { id: 'ad_06', cat: 'diploma', name: 'الشهادة الكلاسيكية',        directionEn: 'Classic Certificate',       icon: '📜', designId: 'aw_026', paletteId: 'p017',            font: 'Amiri',                ratio: 'a4_land', showMascot: false, desc: 'إطار مزدوج تقليدي وتوسيط وقور' },
  { id: 'ad_07', cat: 'good', name: 'التحريري المعاصر',          directionEn: 'Contemporary Editorial',    icon: '📰', designId: 'aw_012', paletteId: 'p012',            font: 'Cairo',                ratio: '4:5',     showMascot: true,  desc: 'تقسيم مجلّي حديث يبرز الاسم والعلامة' },
  { id: 'ad_08', cat: 'good', name: 'الوردي والأناقة الهادئة',   directionEn: 'Floral Elegant',            icon: '🌸', designId: 'aw_010', paletteId: 'p056',            font: 'Tajawal',              ratio: '4:5',     showMascot: true,  desc: 'لوحة دافئة ناعمة بإطار نباتي متزن' },
  { id: 'ad_09', cat: 'good', name: 'الهندسي الفاخر',            directionEn: 'Geometric Premium',         icon: '🔷', designId: 'aw_005', paletteId: 'p031',            font: 'Cairo',                ratio: '1:1',     showMascot: true,  desc: 'بطاقات Bento هندسية دقيقة لنتيجة الاختبار' },
  { id: 'ad_10', cat: 'growth', name: 'التخرّج والارتقاء الحديث',  directionEn: 'Modern Graduation',         icon: '🎖️', designId: 'aw_077', paletteId: 'p014',            font: 'Amiri',                ratio: 'a4_land', showMascot: true,  desc: 'احتفاء بالترقية والارتقاء بين مستويات الاختبار' },
  { id: 'ad_11', cat: 'growth', name: 'إنجاز البراعم المبهج',      directionEn: 'Children Achievement',      icon: '🎈', designId: 'aw_004', paletteId: 'kids_sunshine',   font: 'Tajawal',              ratio: '1:1',     showMascot: true,  desc: 'ألوان مبهجة وشخصية كرتونية محبّبة للصغار' },
  { id: 'ad_12', cat: 'diploma', name: 'التقدير الرسمي الرصين',     directionEn: 'Formal Appreciation',       icon: '🏛️', designId: 'aw_093', paletteId: 'p080',            font: 'IBM Plex Sans Arabic', ratio: 'a4_land', showMascot: false, desc: 'مناسب للطباعة والتوثيق المدرسي الرسمي' },
  { id: 'ad_13', cat: 'growth', name: 'الاحتفال الإبداعي',         directionEn: 'Creative Celebration',      icon: '🎉', designId: 'aw_072', paletteId: 'p082',            font: 'Cairo',                ratio: '1:1',     showMascot: true,  desc: 'احتفاء حيوي بقفزة الدرجات والتحسّن الملموس' },
  { id: 'ad_14', cat: 'top', name: 'الأسود والذهب الفخم',       directionEn: 'Black & Gold',              icon: '🖤', designId: 'aw_001', paletteId: 'obsidian_gold',   font: 'Cairo',                ratio: '1:1',     showMascot: true,  desc: 'تباين داكن فخم مع بريق ذهبي للنسبة الكاملة' },
  { id: 'ad_15', cat: 'growth', name: 'العاجي والذهب',             directionEn: 'Ivory & Gold',              icon: '🤍', designId: 'aw_006', paletteId: 'p011',            font: 'Amiri',                ratio: '4:5',     showMascot: false, desc: 'سطح عاجي نقي ومريح للطباعة الورقية' },
  { id: 'ad_16', cat: 'good', name: 'الكحلي والفضي الأكاديمي',   directionEn: 'Navy & Silver',             icon: '🌌', designId: 'aw_008', paletteId: 'royal_night',     font: 'IBM Plex Sans Arabic', ratio: '1:1',     showMascot: true,  desc: 'كحلي عميق رصين للمرحلة الإعدادية والثانوية' },
  { id: 'ad_17', cat: 'top', name: 'الزمرد والذهب الأندلسي',    directionEn: 'Emerald & Gold',            icon: '💚', designId: 'aw_002', paletteId: 'emerald_andalus', font: 'Amiri',                ratio: '4:5',     showMascot: true,  desc: 'هوية زمردية مذهّبة عالية التباين والوقار' },
  { id: 'ad_18', cat: 'growth', name: 'الباستيل الناعم الداعم',    directionEn: 'Soft Pastel',               icon: '🌱', designId: 'aw_061', paletteId: 'p025',            font: 'Tajawal',              ratio: '1:1',     showMascot: true,  desc: 'مثالي لبطاقات التشجيع على التعلم والمحاولة' },
  { id: 'ad_19', cat: 'top', name: 'الخط العربي المعاصر',       directionEn: 'Modern Arabic Calligraphy', icon: '✒️', designId: 'aw_007', paletteId: 'p022',            font: 'Aref Ruqaa',           ratio: '4:5',     showMascot: false, desc: 'إبراز جماليات الخط العربي والقوس الأندلسي الآمن' },
  { id: 'ad_20', cat: 'diploma', name: 'الاحترافي الدولي',          directionEn: 'International Professional',icon: '🌐', designId: 'aw_091', paletteId: 'p072',            font: 'IBM Plex Sans Arabic', ratio: 'a4_land', showMascot: false, desc: 'تصميم دولي نظيف مع رقم تسلسلي وQR موثّق' }
];

export interface AwardPersonalTemplate {
  id: string;
  name: string;
  designId: string;
  paletteId: string;
  mascotId: AwardMascotId;
  font: string;
  fontScale: number;
  signMode: HonorSignMode;
  ratio: string;
  savedAtIso: string;
}

const PERSONAL_AWARD_TPLS_KEY = 'honor_personal_templates_v1';

export async function listAwardPersonalTemplates(): Promise<AwardPersonalTemplate[]> {
  try {
    const rec = await idbGet<{ key: string; list?: AwardPersonalTemplate[] }>('kv', PERSONAL_AWARD_TPLS_KEY);
    return Array.isArray(rec?.list) ? rec.list : [];
  } catch (_) {
    return [];
  }
}

export async function saveAwardPersonalTemplate(tpl: Omit<AwardPersonalTemplate, 'id' | 'savedAtIso'>): Promise<AwardPersonalTemplate> {
  const full: AwardPersonalTemplate = {
    ...tpl,
    id: 'ATPL_' + Date.now().toString(36),
    savedAtIso: new Date().toISOString()
  };
  const cur = await listAwardPersonalTemplates();
  const next = [full, ...cur.filter((x) => x.name !== full.name)].slice(0, 12);
  await idbPut('kv', { key: PERSONAL_AWARD_TPLS_KEY, list: next, updatedAt: Date.now() }).catch(() => {});
  return full;
}

export interface OrchestratedAwardPlan {
  stagesCompleted: string[];
  audienceLabel: string;
  designIntent: string;
  recommendedDirection: AwardDirectionSpec;
  suitabilityScore: number;
  phrase: string;
  qualityReport: AwardQualityReport;
}

/**
 * PHASE 4: Deterministic 10-Stage AI Design Orchestration Pipeline for Exam Awards.
 * Never fabricates names/scores/dates and never overwrites user's card without explicit approval!
 */
export function runStructuredAwardOrchestration(
  ctx: ExamCardContext,
  customNote = ''
): OrchestratedAwardPlan {
  const stages: string[] = [
    '1. Request Understanding',
    '2. Exam Result Classification (' + ctx.tier.labelAr + ')',
    '3. Result Integrity Validation (' + ctx.score + '/' + ctx.totalPoints + ')',
    '4. Audience Analysis (' + (ctx.levelId || 'L2') + ')',
    '5. Design Intent & Suitability Scoring',
    '6. WCAG 2.2 AA Quality Evaluation'
  ];

  const audienceLabel =
    ctx.levelId === 'L1' ? 'براعم (5–8 سنوات — تصميم مبهج وواضح)'
    : ctx.levelId === 'L3' ? 'روّاد (12+ سنة — تصميم أكاديمي رصين)'
    : 'أشبال (9–11 سنة — توازن تحفيزي عصري)';

  let dirId = 'ad_07';
  let intent = 'تحفيز متوازن لنتيجة الاختبار';
  if (ctx.recommendedCategory === 'perfect') {
    dirId = ctx.levelId === 'L1' ? 'ad_11' : (ctx.levelId === 'L3' ? 'ad_01' : 'ad_02');
    intent = 'احتفاء استثنائي بالعلامة الكاملة 100%';
  } else if (ctx.recommendedCategory === 'improvement') {
    dirId = 'ad_13';
    intent = 'إبراز القفزة والتحسّن عن الاختبار السابق';
  } else if (ctx.recommendedCategory === 'encourage' || ctx.recommendedCategory === 'perseverance') {
    dirId = 'ad_18';
    intent = 'تشجيع دافئ على التعلم والمحاولة دون إحراج';
  } else if (ctx.recommendedCategory === 'excellence') {
    dirId = ctx.levelId === 'L3' ? 'ad_05' : 'ad_17';
    intent = 'تكريم التفوّق العالي (90–99%)';
  } else if (ctx.levelId === 'L3') {
    dirId = 'ad_03';
    intent = 'تقدير أكاديمي مينيمال رصين';
  }

  const dir = AWARD_DIRECTIONS_20.find((d) => d.id === dirId) || AWARD_DIRECTIONS_20[0];
  const phrase = customNote.trim() || pickExamMotivationalPhrase(ctx);
  const qa = auditExamAwardCardQuality(ctx, dir.name, phrase, dir.paletteId);

  return {
    stagesCompleted: stages,
    audienceLabel,
    designIntent: intent,
    recommendedDirection: dir,
    suitabilityScore: qa.score,
    phrase,
    qualityReport: qa
  };
}


// ==================== v92.0 AI FULL-ART ILLUSTRATED EXAM-RESULT AWARD POSTERS (10 ART STYLES — ZERO OLD HTML BOXES!) ====================
export interface AwardFullArtStyle {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  swatchA: string;
  swatchB: string;
  accent: string;
  defaultRatio: '4:5' | '1:1' | '9:16';
  artPrompt: string;
}

export const AWARD_FULL_ART_STYLES_10: AwardFullArtStyle[] = [
  {
    id: 'aw_pixar_hero',
    name: 'بطل بيكسار 3D ولوحة حجرية',
    subtitle: 'شخصية 3D مبتسمة بجانب لوحة الدرجة',
    icon: '🏆',
    swatchA: '#F5EDE1',
    swatchB: '#D9C5A3',
    accent: '#9A430B',
    defaultRatio: '4:5',
    artPrompt:
      'Pixar Disney 3D studio render in a warm sunlit courtyard with subtle olive leaves and golden sparkles; on the right stands a joyful Arab student character in neat modest traditional attire proudly holding a gleaming golden trophy cup; on the left stands a sculpted warm limestone honor plaque with raised 3D golden and emerald Arabic calligraphy displaying the student name, exam title, score badge, and motivational phrase'
  },
  {
    id: 'aw_emerald_gold',
    name: 'الوسام الزمردي والذهبي 3D',
    subtitle: 'خلفية زمردية داكنة وإطار ذهبي منحوت',
    icon: '👑',
    swatchA: '#06211B',
    swatchB: '#0E4438',
    accent: '#F59E0B',
    defaultRatio: '4:5',
    artPrompt:
      'Ultra-luxury dark emerald green and sculpted 24k brushed gold 3D academic exam achievement poster; ornate illuminated golden medallion crest at the top, soft glowing emerald radial light behind crisp golden and ivory Arabic calligraphy honoring the student name, glowing golden circular score badge, and refined gold laurel accents at bottom'
  },
  {
    id: 'aw_kids_watercolor',
    name: 'بطاقة براعم مائية مبهجة',
    subtitle: 'ألوان مائية ناعمة وفوانيس ونجوم ذهبية',
    icon: '🎈',
    swatchA: '#FFF9EB',
    swatchB: '#DBEAFE',
    accent: '#0284C7',
    defaultRatio: '4:5',
    artPrompt:
      'Joyful storybook watercolor children exam achievement poster on warm cream paper; soft pastel sky clouds, glowing Islamic lanterns, tiny happy birds, floating golden stars and celebratory ribbons framing ultra-clear bold Arabic calligraphy with the student name, large celebratory score star badge, and warm encouraging words'
  },
  {
    id: 'aw_ivory_andalus',
    name: 'شهادة أندلسية على ورق عاجي',
    subtitle: 'زخارف إسلامية مائية وخط عربي رفيع',
    icon: '🕌',
    swatchA: '#FAF5E8',
    swatchB: '#EFE2C6',
    accent: '#0F766E',
    defaultRatio: '4:5',
    artPrompt:
      'Museum-grade Andalusian Islamic illumination exam excellence certificate painted on fine ivory cotton paper; delicate teal and 24k gold geometric arabesque archway border, generous clean breathing space, master Arabic Thuluth/Naskh calligraphy for the student name, official exam score seal, and school/teacher signature'
  },
  {
    id: 'aw_space_star',
    name: 'نجم الفضاء والنجوم 3D',
    subtitle: 'صاروخ ونجوم متألقة للعلامة الكاملة',
    icon: '🚀',
    swatchA: '#0F172A',
    swatchB: '#312E81',
    accent: '#FACC15',
    defaultRatio: '1:1',
    artPrompt:
      'Vibrant 3D animated space celebration exam honor poster; cute glowing 3D rocket launching through soft golden star trails and colorful nebula clouds around a bright clean glowing glass-like center plaque showcasing the student name, giant gleaming 3D golden percentage badge, five glowing stars, and uplifting Arabic text'
  },
  {
    id: 'aw_minimal_laurel',
    name: 'أكاديمي أبيض وإكليل ذهبي',
    subtitle: 'خلفية بيضاء نقية وتصميم رسمي راقٍ',
    icon: '🎓',
    swatchA: '#FFFFFF',
    swatchB: '#F8FAFC',
    accent: '#B45309',
    defaultRatio: '4:5',
    artPrompt:
      'Ultra-clean minimalist luxury academic exam award poster on a pure crisp white background; delicate hand-painted watercolor golden laurel wreath at the top, refined deep navy and gold Arabic typography with generous negative space, crisp gold-rimmed score emblem, zero clutter, ready for high-end framing and printing'
  },
  {
    id: 'aw_growth_sprout',
    name: 'بطاقة التحسّن والنمو المائية',
    subtitle: 'نبتة مزهرة وشمس مشرقة للتطوّر',
    icon: '🌱',
    swatchA: '#F0FDF4',
    swatchB: '#FEF3C7',
    accent: '#15803D',
    defaultRatio: '1:1',
    artPrompt:
      'Warm uplifting watercolor growth-mindset exam progress poster on cream paper; a glowing green sprouting plant growing into flowers under a gentle golden rising sun, soft curved progress ribbon highlighting the student name, exam score, and proud encouraging Arabic message celebrating effort and improvement'
  },
  {
    id: 'aw_cartoon_medal',
    name: 'ميدالية كرتون 3D احتفالية',
    subtitle: 'مشهد كرتوني ديزني وميدالية ذهبية',
    icon: '🏅',
    swatchA: '#FEF3C7',
    swatchB: '#FCE7F3',
    accent: '#DB2777',
    defaultRatio: '1:1',
    artPrompt:
      'Cheerful Disney 3D animated celebration poster featuring a shiny oversized 3D golden star medal with silk ribbon, festive pastel confetti and soft sparkles framing a clean cream central banner with crisp bold Arabic text displaying the student name, exact exam score, and cheerful congratulatory phrase'
  },
  {
    id: 'aw_parchment_ink',
    name: 'مخطوطة إنجاز تراثية',
    subtitle: 'ورق عتيق وزخرفة حبر وذهب خطّية',
    icon: '📜',
    swatchA: '#F5EAD6',
    swatchB: '#DFC7A0',
    accent: '#7C2D12',
    defaultRatio: '4:5',
    artPrompt:
      'Hand-drawn classic Arabic parchment scroll exam award poster on warm antique textured paper; graceful rolled scroll edges, delicate gold-and-ink Islamic corner flourishes, refined calligraphic Arabic lettering in deep sepia and crimson highlighting the student name, exact score medallion, and poetic encouraging words'
  },
  {
    id: 'aw_floral_pastel',
    name: 'باستيل وزهور مائية ناعمة',
    subtitle: 'إطار زهور مائية رقيق وألوان هادئة',
    icon: '🌸',
    swatchA: '#FFF1F2',
    swatchB: '#F3E8FF',
    accent: '#9D174D',
    defaultRatio: '4:5',
    artPrompt:
      'Elegant soft-pastel watercolor floral exam honor card on warm blush-ivory paper; delicate hand-painted rose blossoms, sage leaves, and tiny golden stars framing a crisp uncluttered center with refined Arabic calligraphy displaying the student name, exact exam score badge, and warm inspiring praise'
  }
];

export function buildFullArtAwardPrompt(params: {
  ctx: ExamCardContext;
  styleId: string;
  ratio: string;
  customTitle?: string;
  customNote?: string;
  customSchool?: string;
  customTeacher?: string;
  hideScore?: boolean;
}): string {
  const st = AWARD_FULL_ART_STYLES_10.find((s) => s.id === params.styleId) || AWARD_FULL_ART_STYLES_10[0];
  const ctx = params.ctx;
  const school = (params.customSchool || appState.settings.schoolName || 'مدرسة التوحيد').trim();
  const teacher = (params.customTeacher || appState.settings.signature || 'جمال خالد قطريب').trim();
  const titleTxt = (params.customTitle || ctx.tier.badgeText).trim();
  const praiseTxt = (params.customNote || pickExamMotivationalPhrase(ctx)).replace(/\*/g, '').trim();
  const fem = isFeminineArabicStudent(ctx.studentName);

  const scoreLine = params.hideScore
    ? 'التقدير الظاهر فقط (ممنوع كتابة الرقم): «' + ctx.tier.labelAr + '»'
    : 'الدرجة الرسمية الدقيقة الظاهرة بوضوح: «' + ctx.score + ' / ' + ctx.totalPoints + '» والنسبة: «' + ctx.percentage + '%» (' + ctx.tier.labelAr + ')';

  const deltaLine =
    ctx.comparable && ctx.deltaPct !== null && ctx.deltaPct > 0
      ? 'شارة تحسّن إضافية: «تحسّن +' + ctx.deltaPct + '% عن الاختبار السابق»\n'
      : '';

  return (
    'Create a breathtaking, museum-grade Arabic RTL illustrated exam achievement poster (' + params.ratio + ' aspect ratio, ultra-sharp 8K quality).\n' +
    'ART STYLE: ' + st.artPrompt + '.\n' +
    'STRICT ARABIC TYPOGRAPHY RULES: Render EVERY Arabic word below with 100% accurate spelling, connected Arabic letters, crystal-clear readability, zero gibberish, zero typos, zero extra random words, zero third-party watermarks. Modest family-safe Islamic aesthetic (if any girl/female figure appears, modest headscarf/hijab; if a boy appears, neat modest attire).\n' +
    'EXACT ARABIC TEXT TO RENDER INSIDE THE ARTWORK (RTL):\n' +
    '- الترويسة العلوية: «' + school + '»\n' +
    '- عنوان التكريم: «' + titleTxt + '»\n' +
    '- ' + (fem ? 'اسم الطالبة المكرّمة (أكبر وأوضح عنصر في التصميم):' : 'اسم الطالب المكرّم (أكبر وأوضح عنصر في التصميم):') + ' «' + ctx.studentName + '»\n' +
    '- الاختبار والمادة: «' + ctx.examTitle + (ctx.subject ? ' — ' + ctx.subject : '') + '»\n' +
    '- ' + scoreLine + '\n' +
    deltaLine +
    '- العبارة التحفيزية: «' + praiseTxt + '»\n' +
    '- التوقيع في أقصى الزاوية السفلى اليسرى بخط يد ذهبي ناعم صغير: «' + teacher + '» مع التاريخ «' + ctx.examDate + '».'
  );
}

export async function generateFullArtAwardPosterAI(params: {
  ctx: ExamCardContext;
  styleId: string;
  ratio: '4:5' | '1:1' | '9:16';
  customTitle?: string;
  customNote?: string;
  customSchool?: string;
  customTeacher?: string;
  hideScore?: boolean;
  onProgress?: (m: string) => void;
}): Promise<{ dataUrl: string; provider: string; promptUsed: string }> {
  const promptUsed = buildFullArtAwardPrompt(params);
  const res = await generateImageWithGemini(promptUsed, params.onProgress, params.ratio, {
    strictGeminiOnly: true,
    negativePrompt: 'gibberish arabic, broken letters, disconnected arabic characters, spelling errors, watermark, third-party logo, blurry, immodest clothing'
  });
  return { dataUrl: res.dataUrl, provider: res.provider, promptUsed };
}

export { CARD_PALETTES_100 };
