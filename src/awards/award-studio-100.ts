import { callGeminiSmart, generateImageWithGemini } from '../ai/gemini-engine';
import { CARD_PALETTES_100, getCardPaletteById, type CardPalette100 } from '../cards/card-palettes-100';
import { appState, esc, normAr, resolveGradeLabel } from '../core/state';
import type { StudentResult } from '../core/types';

export type AwardDesignFamily =
  | 'all'
  | 'royal'
  | 'animals'
  | 'kids'
  | 'space'
  | 'quran'
  | 'modern'
  | 'growth'
  | 'trophy'
  | 'subjects'
  | 'diploma';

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
  tier: 1 | 2 | 3 | 4 | 5;
  badgeText: string;
  starsFilled: number;
  meterColor: string;
  meterGlow: string;
  autoMascot: Exclude<AwardMascotId, 'auto'>;
  praiseMale: string;
  praiseFemale: string;
  aiScenePrompt: string;
}

export const AWARD_DESIGN_FAMILIES: Array<{ id: AwardDesignFamily; name: string; icon: string }> = [
  { id: 'all',      name: 'الكل (100)',      icon: '✨' },
  { id: 'royal',    name: 'تكريم ملكي',      icon: '👑' },
  { id: 'animals',  name: 'حيوانات كرتونية', icon: '🦁' },
  { id: 'kids',     name: 'عالم البراعم',    icon: '🎈' },
  { id: 'space',    name: 'فضاء ونجوم',      icon: '🚀' },
  { id: 'quran',    name: 'قرآن وإيمان',     icon: '📖' },
  { id: 'modern',   name: 'عصري وبارز 3D',   icon: '💎' },
  { id: 'growth',   name: 'تحفيز وصعود',     icon: '🌱' },
  { id: 'trophy',   name: 'كؤوس وميداليات',  icon: '🏆' },
  { id: 'subjects', name: 'تخصّصات المواد',  icon: '📚' },
  { id: 'diploma',  name: 'دبلومات رسمية',   icon: '📜' }
];

export const AWARD_MASCOTS_16: Array<{ id: AwardMascotId; name: string; emoji: string; aiSubject: string }> = [
  { id: 'auto',    name: 'تلقائي حسب العلامة', emoji: '✨', aiSubject: 'cute joyful Pixar 3D cartoon animal scholar matching the score' },
  { id: 'lion',    name: 'أسد التفوّق',        emoji: '🦁', aiSubject: 'adorable proud Pixar 3D golden lion cub wearing a tiny royal crown holding a golden trophy' },
  { id: 'falcon',  name: 'صقر القمّة',         emoji: '🦅', aiSubject: 'noble bright Pixar 3D cartoon falcon soaring proudly above sunlit golden clouds' },
  { id: 'owl',     name: 'بومة الحكمة',        emoji: '🦉', aiSubject: 'cute wise Pixar 3D cartoon owl wearing round scholar glasses sitting beside an open book' },
  { id: 'fox',     name: 'ثعلب الذكاء',        emoji: '🦊', aiSubject: 'clever cheerful Pixar 3D cartoon orange fox smiling warmly with a sparkling star' },
  { id: 'panda',   name: 'باندا المثابرة',     emoji: '🐼', aiSubject: 'cute encouraging Pixar 3D cartoon giant panda holding a glowing golden star with warm smile' },
  { id: 'dolphin', name: 'دولفين الإبداع',     emoji: '🐬', aiSubject: 'joyful Pixar 3D cartoon turquoise dolphin leaping cheerfully through sparkling water droplets' },
  { id: 'gazelle', name: 'غزال الرشاقة',       emoji: '🦌', aiSubject: 'graceful friendly Pixar 3D cartoon Arabian gazelle standing proudly in a sunny meadow' },
  { id: 'bunny',   name: 'أرنب البراعم',       emoji: '🐰', aiSubject: 'adorable cheerful Pixar 3D cartoon fluffy bunny holding a blooming green sprout and stars' },
  { id: 'turtle',  name: 'سلحفاة الصبر',       emoji: '🐢', aiSubject: 'cute determined Pixar 3D cartoon little turtle smiling steadily on a sunny path with flowers' },
  { id: 'rocket',  name: 'صاروخ النجوم',       emoji: '🚀', aiSubject: 'vibrant Pixar 3D cartoon golden space rocket launching into a colorful starry sky' },
  { id: 'trophy',  name: 'كأس البطولة',        emoji: '🏆', aiSubject: 'gleaming Pixar 3D sculpted golden championship trophy cup surrounded by warm sparkles' },
  { id: 'crown',   name: 'تاج التميّز',        emoji: '👑', aiSubject: 'luxurious Pixar 3D sculpted golden crown resting on a soft velvet cushion with warm glow' },
  { id: 'lantern', name: 'قنديل العلم',        emoji: '🏮', aiSubject: 'magical glowing Pixar 3D Andalusian golden lantern radiating warm light above an open book' },
  { id: 'sprout',  name: 'نبتة الصعود',        emoji: '🌱', aiSubject: 'radiant Pixar 3D vibrant green seedling sprouting golden leaves under warm morning sunshine' },
  { id: 'star',    name: 'نجمة الإبداع',       emoji: '⭐', aiSubject: 'cheerful Pixar 3D glowing golden smiling star surrounded by soft colorful sparkles' }
];

export const AWARD_DESIGNS_100: AwardDesign100[] = [
  {
    "id": "aw_001",
    "name": "قمة التفوّق الملكية",
    "family": "royal",
    "icon": "👑",
    "layout": "royal_centerpiece",
    "frame": "ornate_double",
    "defaultMascot": "lion",
    "defaultPalette": "emerald_andalus"
  },
  {
    "id": "aw_002",
    "name": "وسام التاج الذهبي",
    "family": "royal",
    "icon": "👑",
    "layout": "hero_score_banner",
    "frame": "sunburst_rays",
    "defaultMascot": "crown",
    "defaultPalette": "obsidian_gold"
  },
  {
    "id": "aw_003",
    "name": "إكليل الغار الأندلسي",
    "family": "royal",
    "icon": "👑",
    "layout": "andalus_archway",
    "frame": "andalus_arch",
    "defaultMascot": "falcon",
    "defaultPalette": "p011"
  },
  {
    "id": "aw_004",
    "name": "دبلوم القصر الفاخر",
    "family": "royal",
    "icon": "👑",
    "layout": "luxury_diploma",
    "frame": "ornate_double",
    "defaultMascot": "trophy",
    "defaultPalette": "royal_sand_c"
  },
  {
    "id": "aw_005",
    "name": "شهادة الإنجاز الماسي",
    "family": "royal",
    "icon": "👑",
    "layout": "modern_bento",
    "frame": "geometric_grid",
    "defaultMascot": "star",
    "defaultPalette": "cobalt_apple"
  },
  {
    "id": "aw_006",
    "name": "درع الفخر الأكاديمي",
    "family": "royal",
    "icon": "👑",
    "layout": "editorial_split",
    "frame": "clean_ribbon",
    "defaultMascot": "lion",
    "defaultPalette": "p014"
  },
  {
    "id": "aw_007",
    "name": "شهادة فرسان التميّز",
    "family": "royal",
    "icon": "👑",
    "layout": "hero_score_banner",
    "frame": "sunburst_rays",
    "defaultMascot": "falcon",
    "defaultPalette": "crimson_gold"
  },
  {
    "id": "aw_008",
    "name": "مخطوطة المجد العلمي",
    "family": "royal",
    "icon": "👑",
    "layout": "luxury_diploma",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "p018"
  },
  {
    "id": "aw_009",
    "name": "ميدالية الشرف الرفيع",
    "family": "royal",
    "icon": "👑",
    "layout": "royal_centerpiece",
    "frame": "botanical_laurel",
    "defaultMascot": "trophy",
    "defaultPalette": "p021"
  },
  {
    "id": "aw_010",
    "name": "شهادة الإتقان الأعلى",
    "family": "royal",
    "icon": "👑",
    "layout": "editorial_split",
    "frame": "ornate_double",
    "defaultMascot": "star",
    "defaultPalette": "p012"
  },
  {
    "id": "aw_011",
    "name": "أسد التفوّق الشجاع",
    "family": "animals",
    "icon": "🦁",
    "layout": "storybook_poster",
    "frame": "sunburst_rays",
    "defaultMascot": "lion",
    "defaultPalette": "p016"
  },
  {
    "id": "aw_012",
    "name": "صقر القمّة المحلّق",
    "family": "animals",
    "icon": "🦁",
    "layout": "hero_score_banner",
    "frame": "clean_ribbon",
    "defaultMascot": "falcon",
    "defaultPalette": "p031"
  },
  {
    "id": "aw_013",
    "name": "بومة الحكمة الذكية",
    "family": "animals",
    "icon": "🦁",
    "layout": "editorial_split",
    "frame": "geometric_grid",
    "defaultMascot": "owl",
    "defaultPalette": "p061"
  },
  {
    "id": "aw_014",
    "name": "ثعلب الذكاء والنباهة",
    "family": "animals",
    "icon": "🦁",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "fox",
    "defaultPalette": "p041"
  },
  {
    "id": "aw_015",
    "name": "باندا المثابرة اللطيف",
    "family": "animals",
    "icon": "🦁",
    "layout": "growth_journey",
    "frame": "botanical_laurel",
    "defaultMascot": "panda",
    "defaultPalette": "p024"
  },
  {
    "id": "aw_016",
    "name": "دولفين الإبداع المرن",
    "family": "animals",
    "icon": "🦁",
    "layout": "modern_bento",
    "frame": "cosmic_orbits",
    "defaultMascot": "dolphin",
    "defaultPalette": "p033"
  },
  {
    "id": "aw_017",
    "name": "غزال السرعة والرشاقة",
    "family": "animals",
    "icon": "🦁",
    "layout": "editorial_split",
    "frame": "botanical_laurel",
    "defaultMascot": "gazelle",
    "defaultPalette": "p025"
  },
  {
    "id": "aw_018",
    "name": "أرنب البراعم السعيد",
    "family": "animals",
    "icon": "🦁",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "bunny",
    "defaultPalette": "p085"
  },
  {
    "id": "aw_019",
    "name": "سلحفاة الصبر والثبات",
    "family": "animals",
    "icon": "🦁",
    "layout": "growth_journey",
    "frame": "botanical_laurel",
    "defaultMascot": "turtle",
    "defaultPalette": "p029"
  },
  {
    "id": "aw_020",
    "name": "نجوم الغابة المتفوقة",
    "family": "animals",
    "icon": "🦁",
    "layout": "hero_score_banner",
    "frame": "stars_confetti",
    "defaultMascot": "lion",
    "defaultPalette": "p082"
  },
  {
    "id": "aw_021",
    "name": "حديقة البراعم السعيدة",
    "family": "kids",
    "icon": "🎈",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "bunny",
    "defaultPalette": "kids_sunshine"
  },
  {
    "id": "aw_022",
    "name": "بالونات النجاح والفرح",
    "family": "kids",
    "icon": "🎈",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "star",
    "defaultPalette": "p083"
  },
  {
    "id": "aw_023",
    "name": "قوس الفرح التعليمي",
    "family": "kids",
    "icon": "🎈",
    "layout": "hero_score_banner",
    "frame": "sunburst_rays",
    "defaultMascot": "panda",
    "defaultPalette": "p081"
  },
  {
    "id": "aw_024",
    "name": "نجوم البطل الصغير",
    "family": "kids",
    "icon": "🎈",
    "layout": "royal_centerpiece",
    "frame": "stars_confetti",
    "defaultMascot": "lion",
    "defaultPalette": "p084"
  },
  {
    "id": "aw_025",
    "name": "مغامرة القمر والنجوم",
    "family": "kids",
    "icon": "🎈",
    "layout": "storybook_poster",
    "frame": "cosmic_orbits",
    "defaultMascot": "rocket",
    "defaultPalette": "p086"
  },
  {
    "id": "aw_026",
    "name": "بطاقة البطل المشجّعة",
    "family": "kids",
    "icon": "🎈",
    "layout": "modern_bento",
    "frame": "clean_ribbon",
    "defaultMascot": "fox",
    "defaultPalette": "p087"
  },
  {
    "id": "aw_027",
    "name": "سحابة التفوّق المرحة",
    "family": "kids",
    "icon": "🎈",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "dolphin",
    "defaultPalette": "p088"
  },
  {
    "id": "aw_028",
    "name": "تاج الأمير الصغير",
    "family": "kids",
    "icon": "🎈",
    "layout": "royal_centerpiece",
    "frame": "sunburst_rays",
    "defaultMascot": "crown",
    "defaultPalette": "p089"
  },
  {
    "id": "aw_029",
    "name": "حكاية نجاح جميلة",
    "family": "kids",
    "icon": "🎈",
    "layout": "growth_journey",
    "frame": "botanical_laurel",
    "defaultMascot": "sprout",
    "defaultPalette": "p090"
  },
  {
    "id": "aw_030",
    "name": "بستان الأزهار المشرق",
    "family": "kids",
    "icon": "🎈",
    "layout": "editorial_split",
    "frame": "stars_confetti",
    "defaultMascot": "bunny",
    "defaultPalette": "p056"
  },
  {
    "id": "aw_031",
    "name": "صاروخ القمّة الفضائي",
    "family": "space",
    "icon": "🚀",
    "layout": "hero_score_banner",
    "frame": "cosmic_orbits",
    "defaultMascot": "rocket",
    "defaultPalette": "royal_night"
  },
  {
    "id": "aw_032",
    "name": "رائد المجرّة العلمي",
    "family": "space",
    "icon": "🚀",
    "layout": "modern_bento",
    "frame": "cosmic_orbits",
    "defaultMascot": "star",
    "defaultPalette": "p034"
  },
  {
    "id": "aw_033",
    "name": "كوكب التميّز المضيء",
    "family": "space",
    "icon": "🚀",
    "layout": "royal_centerpiece",
    "frame": "cosmic_orbits",
    "defaultMascot": "rocket",
    "defaultPalette": "p066"
  },
  {
    "id": "aw_034",
    "name": "رحلة النجوم الساطعة",
    "family": "space",
    "icon": "🚀",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "falcon",
    "defaultPalette": "p038"
  },
  {
    "id": "aw_035",
    "name": "شهاب الإبداع السريع",
    "family": "space",
    "icon": "🚀",
    "layout": "editorial_split",
    "frame": "cosmic_orbits",
    "defaultMascot": "star",
    "defaultPalette": "p070"
  },
  {
    "id": "aw_036",
    "name": "محطة العباقرة 2027",
    "family": "space",
    "icon": "🚀",
    "layout": "modern_bento",
    "frame": "geometric_grid",
    "defaultMascot": "owl",
    "defaultPalette": "p095"
  },
  {
    "id": "aw_037",
    "name": "مدار الإتقان الفضائي",
    "family": "space",
    "icon": "🚀",
    "layout": "hero_score_banner",
    "frame": "cosmic_orbits",
    "defaultMascot": "rocket",
    "defaultPalette": "p062"
  },
  {
    "id": "aw_038",
    "name": "قمر الهداية المضيء",
    "family": "space",
    "icon": "🚀",
    "layout": "andalus_archway",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p096"
  },
  {
    "id": "aw_039",
    "name": "نجم الفجر المتألّق",
    "family": "space",
    "icon": "🚀",
    "layout": "royal_centerpiece",
    "frame": "sunburst_rays",
    "defaultMascot": "star",
    "defaultPalette": "p014"
  },
  {
    "id": "aw_040",
    "name": "فضاء الأبطال الرقمي",
    "family": "space",
    "icon": "🚀",
    "layout": "editorial_split",
    "frame": "cosmic_orbits",
    "defaultMascot": "trophy",
    "defaultPalette": "p099"
  },
  {
    "id": "aw_041",
    "name": "تاج الحفظ والتلاوة",
    "family": "quran",
    "icon": "📖",
    "layout": "andalus_archway",
    "frame": "andalus_arch",
    "defaultMascot": "crown",
    "defaultPalette": "emerald_andalus"
  },
  {
    "id": "aw_042",
    "name": "قنديل العلم والنور",
    "family": "quran",
    "icon": "📖",
    "layout": "andalus_archway",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p022"
  },
  {
    "id": "aw_043",
    "name": "محراب التميّز والإتقان",
    "family": "quran",
    "icon": "📖",
    "layout": "luxury_diploma",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p027"
  },
  {
    "id": "aw_044",
    "name": "وسام التجويد المتقن",
    "family": "quran",
    "icon": "📖",
    "layout": "royal_centerpiece",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "p011"
  },
  {
    "id": "aw_045",
    "name": "روضة الإيمان والعلم",
    "family": "quran",
    "icon": "📖",
    "layout": "growth_journey",
    "frame": "botanical_laurel",
    "defaultMascot": "sprout",
    "defaultPalette": "p028"
  },
  {
    "id": "aw_046",
    "name": "بطاقة البركة والتفوّق",
    "family": "quran",
    "icon": "📖",
    "layout": "editorial_split",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p021"
  },
  {
    "id": "aw_047",
    "name": "نور الهداية المشرق",
    "family": "quran",
    "icon": "📖",
    "layout": "storybook_poster",
    "frame": "sunburst_rays",
    "defaultMascot": "star",
    "defaultPalette": "p020"
  },
  {
    "id": "aw_048",
    "name": "منارة التوحيد المذهّبة",
    "family": "quran",
    "icon": "📖",
    "layout": "luxury_diploma",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "p100"
  },
  {
    "id": "aw_049",
    "name": "إجازة الحفظ المبارك",
    "family": "quran",
    "icon": "📖",
    "layout": "andalus_archway",
    "frame": "andalus_arch",
    "defaultMascot": "trophy",
    "defaultPalette": "p018"
  },
  {
    "id": "aw_050",
    "name": "سراج المتقنين",
    "family": "quran",
    "icon": "📖",
    "layout": "hero_score_banner",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p030"
  },
  {
    "id": "aw_051",
    "name": "بطاقة العلامة العملاقة",
    "family": "modern",
    "icon": "💎",
    "layout": "modern_bento",
    "frame": "clean_ribbon",
    "defaultMascot": "trophy",
    "defaultPalette": "royal_sand_c"
  },
  {
    "id": "aw_052",
    "name": "كريستال أبل العصري",
    "family": "modern",
    "icon": "💎",
    "layout": "editorial_split",
    "frame": "geometric_grid",
    "defaultMascot": "star",
    "defaultPalette": "cobalt_apple"
  },
  {
    "id": "aw_053",
    "name": "لوحة الإنجاز السويسرية",
    "family": "modern",
    "icon": "💎",
    "layout": "modern_bento",
    "frame": "geometric_grid",
    "defaultMascot": "falcon",
    "defaultPalette": "swiss_ivory"
  },
  {
    "id": "aw_054",
    "name": "شارة التقدّم المضيئة",
    "family": "modern",
    "icon": "💎",
    "layout": "hero_score_banner",
    "frame": "clean_ribbon",
    "defaultMascot": "rocket",
    "defaultPalette": "p031"
  },
  {
    "id": "aw_055",
    "name": "التميّز الزمردي النقي",
    "family": "modern",
    "icon": "💎",
    "layout": "royal_centerpiece",
    "frame": "clean_ribbon",
    "defaultMascot": "trophy",
    "defaultPalette": "p021"
  },
  {
    "id": "aw_056",
    "name": "بطاقة القمّة المشمشية",
    "family": "modern",
    "icon": "💎",
    "layout": "modern_bento",
    "frame": "sunburst_rays",
    "defaultMascot": "fox",
    "defaultPalette": "p041"
  },
  {
    "id": "aw_057",
    "name": "الإنجاز الفيروزي 3D",
    "family": "modern",
    "icon": "💎",
    "layout": "editorial_split",
    "frame": "clean_ribbon",
    "defaultMascot": "dolphin",
    "defaultPalette": "imperial_teal"
  },
  {
    "id": "aw_058",
    "name": "الأناقة البنفسجية 3D",
    "family": "modern",
    "icon": "💎",
    "layout": "hero_score_banner",
    "frame": "cosmic_orbits",
    "defaultMascot": "owl",
    "defaultPalette": "p061"
  },
  {
    "id": "aw_059",
    "name": "السبورة التحفيزية",
    "family": "modern",
    "icon": "💎",
    "layout": "modern_bento",
    "frame": "geometric_grid",
    "defaultMascot": "star",
    "defaultPalette": "slate_chalk"
  },
  {
    "id": "aw_060",
    "name": "لوحة الفخر الذهبية",
    "family": "modern",
    "icon": "💎",
    "layout": "royal_centerpiece",
    "frame": "ornate_double",
    "defaultMascot": "lion",
    "defaultPalette": "p042"
  },
  {
    "id": "aw_061",
    "name": "بطاقة الصعود المستمر",
    "family": "growth",
    "icon": "🌱",
    "layout": "growth_journey",
    "frame": "botanical_laurel",
    "defaultMascot": "sprout",
    "defaultPalette": "p024"
  },
  {
    "id": "aw_062",
    "name": "خطوة شجاعة نحو القمّة",
    "family": "growth",
    "icon": "🌱",
    "layout": "growth_journey",
    "frame": "botanical_laurel",
    "defaultMascot": "turtle",
    "defaultPalette": "p029"
  },
  {
    "id": "aw_063",
    "name": "بذرة الأمل والنمو",
    "family": "growth",
    "icon": "🌱",
    "layout": "storybook_poster",
    "frame": "botanical_laurel",
    "defaultMascot": "sprout",
    "defaultPalette": "p025"
  },
  {
    "id": "aw_064",
    "name": "همّة لا تستسلم أبداً",
    "family": "growth",
    "icon": "🌱",
    "layout": "hero_score_banner",
    "frame": "sunburst_rays",
    "defaultMascot": "panda",
    "defaultPalette": "p043"
  },
  {
    "id": "aw_065",
    "name": "بطل التحسّن الأكبر",
    "family": "growth",
    "icon": "🌱",
    "layout": "growth_journey",
    "frame": "sunburst_rays",
    "defaultMascot": "rocket",
    "defaultPalette": "p046"
  },
  {
    "id": "aw_066",
    "name": "أنت قادر على الأعلى",
    "family": "growth",
    "icon": "🌱",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "bunny",
    "defaultPalette": "p050"
  },
  {
    "id": "aw_067",
    "name": "رحلة التطوّر الهادئة",
    "family": "growth",
    "icon": "🌱",
    "layout": "editorial_split",
    "frame": "botanical_laurel",
    "defaultMascot": "turtle",
    "defaultPalette": "p023"
  },
  {
    "id": "aw_068",
    "name": "قريب جداً من القمّة",
    "family": "growth",
    "icon": "🌱",
    "layout": "growth_journey",
    "frame": "clean_ribbon",
    "defaultMascot": "gazelle",
    "defaultPalette": "p047"
  },
  {
    "id": "aw_069",
    "name": "إشراقة المحاولة الصادقة",
    "family": "growth",
    "icon": "🌱",
    "layout": "royal_centerpiece",
    "frame": "sunburst_rays",
    "defaultMascot": "sprout",
    "defaultPalette": "p016"
  },
  {
    "id": "aw_070",
    "name": "وسام الصبر والمثابرة",
    "family": "growth",
    "icon": "🌱",
    "layout": "modern_bento",
    "frame": "botanical_laurel",
    "defaultMascot": "panda",
    "defaultPalette": "p026"
  },
  {
    "id": "aw_071",
    "name": "كأس البطولة الذهبي",
    "family": "trophy",
    "icon": "🏆",
    "layout": "hero_score_banner",
    "frame": "sunburst_rays",
    "defaultMascot": "trophy",
    "defaultPalette": "obsidian_gold"
  },
  {
    "id": "aw_072",
    "name": "الميدالية الذهبية الأولى",
    "family": "trophy",
    "icon": "🏆",
    "layout": "royal_centerpiece",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "p011"
  },
  {
    "id": "aw_073",
    "name": "درع المركز الأول",
    "family": "trophy",
    "icon": "🏆",
    "layout": "editorial_split",
    "frame": "sunburst_rays",
    "defaultMascot": "lion",
    "defaultPalette": "crimson_gold"
  },
  {
    "id": "aw_074",
    "name": "وسام الوردة الإبداعي",
    "family": "trophy",
    "icon": "🏆",
    "layout": "storybook_poster",
    "frame": "stars_confetti",
    "defaultMascot": "star",
    "defaultPalette": "p051"
  },
  {
    "id": "aw_075",
    "name": "الكأس الكريستالي اللامع",
    "family": "trophy",
    "icon": "🏆",
    "layout": "modern_bento",
    "frame": "cosmic_orbits",
    "defaultMascot": "trophy",
    "defaultPalette": "p036"
  },
  {
    "id": "aw_076",
    "name": "منصة القمّة المشرّفة",
    "family": "trophy",
    "icon": "🏆",
    "layout": "hero_score_banner",
    "frame": "clean_ribbon",
    "defaultMascot": "falcon",
    "defaultPalette": "p032"
  },
  {
    "id": "aw_077",
    "name": "خاتم التميّز الملكي",
    "family": "trophy",
    "icon": "🏆",
    "layout": "royal_centerpiece",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "p055"
  },
  {
    "id": "aw_078",
    "name": "شريط النصر والتفوّق",
    "family": "trophy",
    "icon": "🏆",
    "layout": "editorial_split",
    "frame": "clean_ribbon",
    "defaultMascot": "trophy",
    "defaultPalette": "p053"
  },
  {
    "id": "aw_079",
    "name": "وسام الأمانة والنزاهة",
    "family": "trophy",
    "icon": "🏆",
    "layout": "luxury_diploma",
    "frame": "ornate_double",
    "defaultMascot": "owl",
    "defaultPalette": "p017"
  },
  {
    "id": "aw_080",
    "name": "كأس التفوّق الشامل",
    "family": "trophy",
    "icon": "🏆",
    "layout": "modern_bento",
    "frame": "sunburst_rays",
    "defaultMascot": "trophy",
    "defaultPalette": "p094"
  },
  {
    "id": "aw_081",
    "name": "عبقري الرياضيات والمنطق",
    "family": "subjects",
    "icon": "📚",
    "layout": "modern_bento",
    "frame": "geometric_grid",
    "defaultMascot": "owl",
    "defaultPalette": "p032"
  },
  {
    "id": "aw_082",
    "name": "فارس اللغة العربية",
    "family": "subjects",
    "icon": "📚",
    "layout": "luxury_diploma",
    "frame": "andalus_arch",
    "defaultMascot": "falcon",
    "defaultPalette": "p013"
  },
  {
    "id": "aw_083",
    "name": "عالم العلوم المبدع",
    "family": "subjects",
    "icon": "📚",
    "layout": "hero_score_banner",
    "frame": "cosmic_orbits",
    "defaultMascot": "rocket",
    "defaultPalette": "p033"
  },
  {
    "id": "aw_084",
    "name": "بطل العقيدة والفقه",
    "family": "subjects",
    "icon": "📚",
    "layout": "andalus_archway",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p021"
  },
  {
    "id": "aw_085",
    "name": "نجم التلاوة والتجويد",
    "family": "subjects",
    "icon": "📚",
    "layout": "royal_centerpiece",
    "frame": "andalus_arch",
    "defaultMascot": "crown",
    "defaultPalette": "emerald_andalus"
  },
  {
    "id": "aw_086",
    "name": "مبدع الخط والإملاء",
    "family": "subjects",
    "icon": "📚",
    "layout": "luxury_diploma",
    "frame": "ornate_double",
    "defaultMascot": "gazelle",
    "defaultPalette": "p075"
  },
  {
    "id": "aw_087",
    "name": "بطل الحساب السريع",
    "family": "subjects",
    "icon": "📚",
    "layout": "editorial_split",
    "frame": "geometric_grid",
    "defaultMascot": "fox",
    "defaultPalette": "p039"
  },
  {
    "id": "aw_088",
    "name": "نجم القراءة والفهم",
    "family": "subjects",
    "icon": "📚",
    "layout": "storybook_poster",
    "frame": "botanical_laurel",
    "defaultMascot": "panda",
    "defaultPalette": "p076"
  },
  {
    "id": "aw_089",
    "name": "عبقري التجارب العلمية",
    "family": "subjects",
    "icon": "📚",
    "layout": "modern_bento",
    "frame": "geometric_grid",
    "defaultMascot": "dolphin",
    "defaultPalette": "p035"
  },
  {
    "id": "aw_090",
    "name": "فارس اللغات والتعبير",
    "family": "subjects",
    "icon": "📚",
    "layout": "hero_score_banner",
    "frame": "clean_ribbon",
    "defaultMascot": "star",
    "defaultPalette": "p064"
  },
  {
    "id": "aw_091",
    "name": "دبلوم هارفارد الكلاسيكي",
    "family": "diploma",
    "icon": "📜",
    "layout": "luxury_diploma",
    "frame": "ornate_double",
    "defaultMascot": "trophy",
    "defaultPalette": "p052"
  },
  {
    "id": "aw_092",
    "name": "دبلوم أكسفورد الملكي",
    "family": "diploma",
    "icon": "📜",
    "layout": "luxury_diploma",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "p014"
  },
  {
    "id": "aw_093",
    "name": "شهادة الأندلس المذهّبة",
    "family": "diploma",
    "icon": "📜",
    "layout": "andalus_archway",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p100"
  },
  {
    "id": "aw_094",
    "name": "شهادة الياسمين الدمشقي",
    "family": "diploma",
    "icon": "📜",
    "layout": "luxury_diploma",
    "frame": "botanical_laurel",
    "defaultMascot": "sprout",
    "defaultPalette": "p012"
  },
  {
    "id": "aw_095",
    "name": "دبلوم الزمرد الأعلى",
    "family": "diploma",
    "icon": "📜",
    "layout": "luxury_diploma",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "p022"
  },
  {
    "id": "aw_096",
    "name": "وثيقة التفوّق الرسمية",
    "family": "diploma",
    "icon": "📜",
    "layout": "editorial_split",
    "frame": "clean_ribbon",
    "defaultMascot": "trophy",
    "defaultPalette": "p072"
  },
  {
    "id": "aw_097",
    "name": "شهادة شكر ولي الأمر",
    "family": "diploma",
    "icon": "📜",
    "layout": "royal_centerpiece",
    "frame": "botanical_laurel",
    "defaultMascot": "sprout",
    "defaultPalette": "p054"
  },
  {
    "id": "aw_098",
    "name": "وسام الحضور والالتزام",
    "family": "diploma",
    "icon": "📜",
    "layout": "modern_bento",
    "frame": "clean_ribbon",
    "defaultMascot": "gazelle",
    "defaultPalette": "p048"
  },
  {
    "id": "aw_099",
    "name": "شهادة الترقية للأعلى",
    "family": "diploma",
    "icon": "📜",
    "layout": "growth_journey",
    "frame": "sunburst_rays",
    "defaultMascot": "rocket",
    "defaultPalette": "p019"
  },
  {
    "id": "aw_100",
    "name": "الشهادة الأكاديمية النقية",
    "family": "diploma",
    "icon": "📜",
    "layout": "luxury_diploma",
    "frame": "geometric_grid",
    "defaultMascot": "owl",
    "defaultPalette": "p080"
  }
];

export function getAwardDesignById(id: string): AwardDesign100 {
  return AWARD_DESIGNS_100.find((d) => d.id === id) || AWARD_DESIGNS_100[0];
}

// ==================== WCAG 2.2 AA/AAA PROGRAMMATIC CONTRAST GUARD (Rules 41–44) ====================
function parseHexRgb(hex: string): [number, number, number] {
  const clean = String(hex || '').trim().replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16)
    ];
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
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return Number(((hi + 0.05) / (lo + 0.05)).toFixed(2));
}

export function ensureWcagInk(preferredHex: string, bgHex: string, minRatio = 4.5): string {
  if (/^#[0-9a-fA-F]{6}$/.test(preferredHex) && wcagContrastRatio(preferredHex, bgHex) >= minRatio) {
    return preferredHex;
  }
  const darkInk = '#111827';
  const lightInk = '#F8FAFC';
  return wcagContrastRatio(darkInk, bgHex) >= wcagContrastRatio(lightInk, bgHex) ? darkInk : lightInk;
}

// ==================== GENDER-AWARE ARABIC GROWTH-MINDSET PRAISE (Rules 1–8, 53) ====================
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
  if (rawFirst.endsWith('ة') && rawFirst !== 'حمزة' && rawFirst !== 'أسامة' && rawFirst !== 'معاوية' && rawFirst !== 'حذيفة' && rawFirst !== 'طلحة' && rawFirst !== 'عبيدة' && rawFirst !== 'قتيبة') {
    return true;
  }
  return false;
}

export function resolveScoreTierVisual(pctRaw: number): ScoreTierVisual {
  const pct = Math.max(0, Math.min(100, Math.round(Number(pctRaw) || 0)));
  if (pct >= 95) {
    return {
      tier: 5,
      badgeText: '👑 قمة الإتقان والتفوّق',
      starsFilled: 5,
      meterColor: '#059669',
      meterGlow: 'rgba(5,150,105,0.28)',
      autoMascot: 'lion',
      praiseMale: 'ما شاء الله! إصرارك ومراجعتك الدقيقة أثمرا هذه الدرجة المشرفة؛ بارك الله في همّتك وعلمك.',
      praiseFemale: 'ما شاء الله! إصراركِ ومراجعتكِ الدقيقة أثمرا هذه الدرجة المشرفة؛ بارك الله في همّتكِ وعلمكِ.',
      aiScenePrompt: 'celebratory golden sunburst and royal victory aura'
    };
  }
  if (pct >= 85) {
    return {
      tier: 4,
      badgeText: '🌟 امتياز وهمّة عالية',
      starsFilled: 4.5,
      meterColor: '#0D9488',
      meterGlow: 'rgba(13,148,136,0.26)',
      autoMascot: 'falcon',
      praiseMale: 'أداء ممتاز يعكس فهماً متيناً واجتهاداً صادقاً؛ خطوة واحدة تفصلك عن العلامة الكاملة.',
      praiseFemale: 'أداء ممتاز يعكس فهماً متيناً واجتهاداً صادقاً؛ خطوة واحدة تفصلكِ عن العلامة الكاملة.',
      aiScenePrompt: 'bright triumphant sunlit sky with soaring upward energy'
    };
  }
  if (pct >= 70) {
    return {
      tier: 3,
      badgeText: '🚀 تقدّم واضح ومستمر',
      starsFilled: 4,
      meterColor: '#0284C7',
      meterGlow: 'rgba(2,132,199,0.26)',
      autoMascot: 'fox',
      praiseMale: 'جهد طيّب ونتيجة مشجّعة تُظهر تطوّراً جميلاً؛ بمراجعة سريعة ستبلغ القمّة بإذن الله.',
      praiseFemale: 'جهد طيّب ونتيجة مشجّعة تُظهر تطوّراً جميلاً؛ بمراجعة سريعة ستبلغين القمّة بإذن الله.',
      aiScenePrompt: 'cheerful bright morning sky with encouraging upward sparkles'
    };
  }
  if (pct >= 50) {
    return {
      tier: 2,
      badgeText: '🌱 بداية طيبة — صعود قادم',
      starsFilled: 3,
      meterColor: '#D97706',
      meterGlow: 'rgba(217,119,6,0.25)',
      autoMascot: 'panda',
      praiseMale: 'خطوة طيبة ومحاولة صادقة؛ بمراجعة هادئة لأهم النقاط ستحقق درجة أعلى في القادم.',
      praiseFemale: 'خطوة طيبة ومحاولة صادقة؛ بمراجعة هادئة لأهم النقاط ستحققين درجة أعلى في القادم.',
      aiScenePrompt: 'warm encouraging sunlit garden with gentle growing sprout energy'
    };
  }
  return {
    tier: 1,
    badgeText: '💪 محاولة شجاعة للانطلاق',
    starsFilled: 2,
    meterColor: '#EA580C',
    meterGlow: 'rgba(234,88,12,0.24)',
    autoMascot: 'bunny',
    praiseMale: 'نقدّر شجاعتك في المحاولة؛ نراجع الدرس بهدوء معاً خطوة بخطوة وستلمس فرقاً رائعاً.',
    praiseFemale: 'نقدّر شجاعتكِ في المحاولة؛ نراجع الدرس بهدوء معاً خطوة بخطوة وستلمسين فرقاً رائعاً.',
    aiScenePrompt: 'warm gentle comforting pastel sunrise garden symbolizing fresh growth and hope'
  };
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

/**
 * STRICT SAFE-ZONE FRAME SVGS (Rules 14, 20, 70, 94):
 * Every line stays strictly inside the outer 24px border so NO text, title, logo, or QR EVER touches a frame line!
 */
function buildSafeFrameSvg(frame: AwardFrameKind, p: CardPalette100, W: number, H: number): string {
  const u = uid();
  // Subtle diagonal security watermark (Rule 88: 4-5% opacity)
  const wm =
    '<text x="' + (W / 2) + '" y="' + (H / 2) + '" text-anchor="middle" font-family="Cairo,sans-serif" font-size="94" font-weight="900" fill="' + p.ink + '" opacity="0.035" transform="rotate(-24 ' + (W / 2) + ' ' + (H / 2) + ')">' +
    esc(appState.settings.schoolName || 'مدرسة التوحيد') + '</text>';

  if (frame === 'andalus_arch') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
      '<defs><radialGradient id="af_' + u + '" cx="50%" cy="10%" r="65%"><stop offset="0%" stop-color="' + p.accent + '" stop-opacity="0.18"/><stop offset="100%" stop-color="' + p.accent + '" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#af_' + u + ')"/>' + wm +
      // Outer safe perimeter border (never crosses text!)
      '<rect x="16" y="16" width="' + (W - 32) + '" height="' + (H - 32) + '" rx="34" fill="none" stroke="' + p.accent + '" stroke-opacity="0.55" stroke-width="4"/>' +
      // Delicate pointed corner finials strictly in the 26px margin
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
  return 'TW-' + yr + '-' + String(seed).padStart(4, '0');
}

/**
 * WORLD-CLASS 100-STANDARD HONOR CARD ENGINE (v82.0)
 * - 8 GENUINELY DIFFERENT Visual Architectures (never cookie-cutter!)
 * - Automatic WCAG 2.2 AA/AAA Contrast Guard across ALL 100 palettes
 * - Strict Safe Zone (zero frame-text collision), letter-spacing: 0, <bdi dir="ltr">
 * - Zero dead vertical space, giant student name + giant score + 5-tier visual meter
 * - Gender-aware Growth Mindset praise + Unique Serial ID + White QR Quiet Zone
 */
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
  hideScore: boolean;
  qrSvg: string;
  dateStr: string;
  editable: boolean;
}): { html: string; W: number; H: number } {
  const isLand = params.ratio === '16:9' || params.ratio === 'a4_land';
  const W = isLand ? 1520 : 1080;
  const H = params.ratio === '1:1' ? 1080 : params.ratio === '9:16' ? 1720 : isLand ? 1080 : 1350;

  const r = params.result;
  const design = getAwardDesignById(params.designId);
  const pal = getCardPaletteById(params.paletteId || design.defaultPalette);

  const rawScore = Number(r.score);
  const rawMax = Number(r.totalPoints);
  const hasFrac = Number.isFinite(rawMax) && rawMax > 0 && Number.isFinite(rawScore) && rawScore >= 0;
  const derivedPct = hasFrac ? Math.round((rawScore / rawMax) * 100) : (Number(r.percentage) || 0);
  const pct = Math.max(0, Math.min(100, Number.isFinite(Number(r.percentage)) && r.percentage >= 0 ? Math.round(Number(r.percentage)) : derivedPct));
  const markFrac = hasFrac ? (rawScore + ' / ' + rawMax) : (pct + '%');
  const tier = resolveScoreTierVisual(pct);
  const gradeTxt = resolveGradeLabel(pct, r.gradeLabel);
  const isFem = isFeminineArabicStudent(r.studentName);
  const resolvedMascot: Exclude<AwardMascotId, 'auto'> =
    params.mascotId === 'auto'
      ? (design.family === 'animals' ? design.defaultMascot : tier.autoMascot)
      : params.mascotId;

  // WCAG 2.2 AA/AAA Guaranteed Inks!
  const outerTitleInk = ensureWcagInk(pal.titleInk, pal.bg, 4.5);
  const outerMutedInk = ensureWcagInk(pal.muted, pal.bg2, 4.5);
  const cardTitleInk = ensureWcagInk(pal.cardTitle, pal.cardBg, 7.0);
  const cardBodyInk = ensureWcagInk(pal.cardText, pal.cardBg, 4.5);
  const accentBtnInk = ensureWcagInk('#FFFFFF', pal.accent, 4.5);
  const meterBtnInk = ensureWcagInk('#FFFFFF', tier.meterColor, 4.5);

  const ce = params.editable ? ' contenteditable="true" spellcheck="false"' : '';
  const schoolName = appState.settings.schoolName || 'مدرسة التوحيد';
  const sigName = appState.settings.signature || 'جمال خالد قطريب';
  const titleStr = params.customTitle.trim() || design.name;
  const subStr = params.customSub.trim() || (isFem ? 'تُمنح هذه البطاقة بكل فخر واعتزاز للمتميّزة:' : 'تُمنح هذه البطاقة بكل فخر واعتزاز للمتميّز:');
  const praiseStr = params.customNote.trim() || (isFem ? tier.praiseFemale : tier.praiseMale);
  const serialId = buildSerialCode(r);

  const logoHtml = appState.settings.schoolLogoDataUrl
    ? '<img src="' + appState.settings.schoolLogoDataUrl + '" style="width:76px;height:76px;border-radius:20px;object-fit:cover;border:2.5px solid ' + pal.accent + ';box-shadow:0 6px 14px rgba(0,0,0,0.16);flex-shrink:0;" alt=""/>'
    : '<div style="width:76px;height:76px;border-radius:20px;background:' + pal.cardBg + ';border:2.5px solid ' + pal.accent + ';display:flex;align-items:center;justify-content:center;font-size:36px;flex-shrink:0;">' + design.icon + '</div>';

  // Rule 85: Mandatory White Quiet Zone around QR Code so it scans cleanly on EVERY dark or light theme!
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

  // Reusable High-Contrast Progress Meter (Goal-Gradient Effect!)
  const meterBarHtml = (widthPct = Math.max(8, pct)) =>
    '<div style="width:100%;height:18px;border-radius:999px;background:rgba(148,163,184,0.25);overflow:hidden;border:1.5px solid rgba(148,163,184,0.38);">' +
      '<div style="width:' + widthPct + '%;height:100%;border-radius:999px;background:linear-gradient(90deg,' + tier.meterColor + ' 0%,' + pal.accent + ' 100%);"></div>' +
    '</div>';

  // Reusable Centered High-Impact Score Plaque (Rule 11, 17, 21, 56 — ZERO clutter, HUGE readability!)
  const scorePlaqueHtml = params.hideScore
    ? '<div style="width:100%;max-width:760px;padding:18px 28px;border-radius:26px;background:' + pal.accentSoft + ';border:2.5px solid ' + pal.accent + ';display:flex;align-items:center;justify-content:space-between;gap:14px;">' +
        '<span style="font-size:32px;font-weight:900;color:' + cardTitleInk + ';">' + esc(tier.badgeText) + '</span>' +
        '<div style="display:flex;gap:5px;">' + starsHtml(38) + '</div>' +
      '</div>'
    : '<div style="width:100%;max-width:820px;padding:18px 26px;border-radius:26px;background:' + (pal.dark ? 'rgba(255,255,255,0.06)' : '#F8FAFC') + ';border:3px solid ' + tier.meterColor + ';box-shadow:0 10px 24px ' + tier.meterGlow + ';display:flex;flex-direction:column;gap:12px;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;">' +
          '<div style="display:flex;align-items:center;gap:16px;">' +
            '<span style="font-size:78px;font-weight:900;line-height:0.95;color:' + tier.meterColor + ';"><bdi dir="ltr">' + pct + '%</bdi></span>' +
            '<div style="display:flex;flex-direction:column;align-items:flex-start;gap:4px;">' +
              '<span style="padding:6px 18px;border-radius:999px;background:' + tier.meterColor + ';color:' + meterBtnInk + ';font-size:26px;font-weight:900;">العلامة: <bdi dir="ltr">' + esc(markFrac) + '</bdi></span>' +
              '<span style="font-size:21px;font-weight:800;color:' + cardBodyInk + ';">' + esc(gradeTxt) + '</span>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">' +
            '<div style="display:flex;gap:4px;">' + starsHtml(38) + '</div>' +
            '<span style="font-size:20px;font-weight:900;color:' + cardTitleInk + ';">' + esc(tier.badgeText) + '</span>' +
          '</div>' +
        '</div>' +
        meterBarHtml() +
      '</div>';

  // Clean Unified Masthead (strictly inside 56px safe padding — ZERO line overlap!)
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

  // Clean Unified Footer with Serial ID & Signature (Rule 69, 86)
  const footerHtml =
    '<div style="position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:14px;padding-top:12px;border-top:2px solid ' + pal.rule + ';">' +
      '<div style="font-size:20px;font-weight:800;color:' + outerMutedInk + ';">' + esc(params.dateStr) + ' &nbsp;•&nbsp; <bdi dir="ltr">' + esc(serialId) + '</bdi></div>' +
      '<div style="font-family:Aref Ruqaa,Amiri,serif;font-size:34px;font-weight:700;color:' + outerTitleInk + ';line-height:1.1;">' + esc(sigName) + '</div>' +
    '</div>';

  const nameSz = fitNameFontSize(r.studentName, isLand ? 68 : 72);
  const lay = isLand ? 'editorial_split' : design.layout;
  let bodyContent = '';

  // ==================== LAYOUT 1: EDITORIAL SPLIT (Dramatic 2-Column Magazine Card!) ====================
  if (lay === 'editorial_split') {
    const sideInk = ensureWcagInk('#FFFFFF', tier.meterColor, 4.5);
    bodyContent =
      '<div style="position:relative;z-index:3;flex:1;display:grid;grid-template-columns:340px minmax(0,1fr);border-radius:34px;overflow:hidden;border:3px solid ' + pal.accent + ';box-shadow:0 20px 48px rgba(0,0,0,0.18);">' +
        // Right Bold Hero Column (Mascot + Giant Score)
        '<div style="background:linear-gradient(165deg,' + tier.meterColor + ' 0%,' + pal.accent2 + ' 100%);color:' + sideInk + ';padding:28px 22px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;">' +
          makeMascot(188) +
          (params.hideScore
            ? '<div style="font-size:32px;font-weight:900;">' + esc(gradeTxt) + '</div>'
            : '<div style="font-size:84px;font-weight:900;line-height:0.95;"><bdi dir="ltr">' + pct + '%</bdi></div>' +
              '<div style="padding:7px 22px;border-radius:999px;background:rgba(255,255,255,0.22);border:2px solid rgba(255,255,255,0.55);font-size:27px;font-weight:900;">العلامة: <bdi dir="ltr">' + esc(markFrac) + '</bdi></div>') +
          '<div style="display:flex;gap:4px;">' + starsHtml(34) + '</div>' +
          '<div style="font-size:21px;font-weight:900;opacity:0.95;">' + esc(tier.badgeText) + '</div>' +
        '</div>' +
        // Left Crisp Editorial Column (Name + Exam + Meter + Praise)
        '<div style="background:' + pal.cardBg + ';padding:34px 36px;display:flex;flex-direction:column;justify-content:center;gap:16px;text-align:right;">' +
          '<div style="font-size:23px;font-weight:800;color:' + cardBodyInk + ';">' + esc(subStr) + '</div>' +
          '<h2 class="ab-editable"' + ce + ' style="margin:0;font-size:' + fitNameFontSize(r.studentName, 66) + 'px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + cardTitleInk + ';line-height:1.18;">' + esc(r.studentName) + '</h2>' +
          '<div class="ab-editable"' + ce + ' style="display:inline-flex;align-self:flex-start;padding:8px 22px;border-radius:14px;background:' + pal.accentSoft + ';color:' + cardTitleInk + ';border-right:6px solid ' + pal.accent + ';font-size:25px;font-weight:800;">📘 ' + esc(r.examTitle) + '</div>' +
          meterBarHtml() +
          '<p class="ab-editable"' + ce + ' style="margin:4px 0 0;font-size:25px;font-weight:700;color:' + cardBodyInk + ';line-height:1.6;">' + esc(praiseStr) + '</p>' +
        '</div>' +
      '</div>';

  // ==================== LAYOUT 2: STORYBOOK POSTER (Joyful Pixar/Kids Card!) ====================
  } else if (lay === 'storybook_poster') {
    bodyContent =
      '<div style="position:relative;z-index:3;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:space-between;border-radius:44px;background:' + pal.cardBg + ';border:4px solid ' + pal.accent + ';box-shadow:0 20px 48px rgba(0,0,0,0.16);overflow:hidden;">' +
        // Joyful Curved Top Banner with Overlapping Mascot
        '<div style="width:100%;background:linear-gradient(135deg,' + pal.accent + ' 0%,' + pal.accent2 + ' 100%);padding:22px 32px 58px;text-align:center;position:relative;">' +
          '<div style="font-size:26px;font-weight:900;color:' + accentBtnInk + ';">' + esc(tier.badgeText) + '</div>' +
        '</div>' +
        '<div style="margin-top:-78px;position:relative;z-index:4;">' + makeMascot(186) + '</div>' +
        '<div style="flex:1;width:100%;padding:12px 36px 26px;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;text-align:center;gap:10px;">' +
          '<h2 class="ab-editable"' + ce + ' style="margin:0;font-size:' + nameSz + 'px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + cardTitleInk + ';line-height:1.15;">' + esc(r.studentName) + '</h2>' +
          '<div class="ab-editable"' + ce + ' style="font-size:25px;font-weight:800;color:' + cardBodyInk + ';">📘 ' + esc(r.examTitle) + '</div>' +
          scorePlaqueHtml +
          '<p class="ab-editable"' + ce + ' style="margin:0;max-width:780px;font-size:25px;font-weight:700;color:' + cardBodyInk + ';line-height:1.58;">' + esc(praiseStr) + '</p>' +
        '</div>' +
      '</div>';

  // ==================== LAYOUT 3: HERO SCORE BANNER (Champion Dual Spotlight!) ====================
  } else if (lay === 'hero_score_banner') {
    bodyContent =
      '<div style="position:relative;z-index:3;flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:16px;">' +
        // Top Twin Spotlight Row: Mascot on Right + Giant Score Monument on Left
        '<div style="display:grid;grid-template-columns:250px minmax(0,1fr);gap:18px;align-items:stretch;">' +
          '<div style="background:' + pal.cardBg + ';border:3px solid ' + pal.accent + ';border-radius:32px;padding:18px;display:flex;align-items:center;justify-content:center;box-shadow:0 14px 32px rgba(0,0,0,0.14);">' +
            makeMascot(190) +
          '</div>' +
          '<div style="background:' + pal.cardBg + ';border:3px solid ' + tier.meterColor + ';border-radius:32px;padding:22px 28px;display:flex;flex-direction:column;justify-content:center;gap:12px;box-shadow:0 14px 32px ' + tier.meterGlow + ';">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
              '<span style="font-size:24px;font-weight:900;color:' + cardTitleInk + ';">' + esc(tier.badgeText) + '</span>' +
              '<div style="display:flex;gap:4px;">' + starsHtml(36) + '</div>' +
            '</div>' +
            (params.hideScore
              ? '<div style="font-size:46px;font-weight:900;color:' + tier.meterColor + ';">' + esc(gradeTxt) + '</div>'
              : '<div style="display:flex;align-items:baseline;gap:16px;flex-wrap:wrap;">' +
                  '<span style="font-size:88px;font-weight:900;line-height:0.95;color:' + tier.meterColor + ';"><bdi dir="ltr">' + pct + '%</bdi></span>' +
                  '<span style="padding:8px 22px;border-radius:999px;background:' + tier.meterColor + ';color:' + meterBtnInk + ';font-size:28px;font-weight:900;">العلامة: <bdi dir="ltr">' + esc(markFrac) + '</bdi></span>' +
                '</div>') +
            meterBarHtml() +
          '</div>' +
        '</div>' +
        // Bottom Full-Width Student Honor Plaque
        '<div style="flex:1;background:' + pal.cardBg + ';border:3px solid ' + pal.accent + ';border-radius:34px;padding:24px 34px;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;text-align:center;gap:10px;box-shadow:0 16px 38px rgba(0,0,0,0.14);">' +
          '<div style="font-size:22px;font-weight:800;color:' + cardBodyInk + ';">' + esc(subStr) + '</div>' +
          '<h2 class="ab-editable"' + ce + ' style="margin:0;font-size:' + nameSz + 'px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + cardTitleInk + ';line-height:1.15;">' + esc(r.studentName) + '</h2>' +
          '<div class="ab-editable"' + ce + ' style="padding:6px 24px;border-radius:999px;background:' + pal.accentSoft + ';color:' + cardTitleInk + ';font-size:25px;font-weight:800;">📘 ' + esc(r.examTitle) + '</div>' +
          '<p class="ab-editable"' + ce + ' style="margin:0;max-width:820px;font-size:25px;font-weight:700;color:' + cardBodyInk + ';line-height:1.58;">' + esc(praiseStr) + '</p>' +
        '</div>' +
      '</div>';

  // ==================== LAYOUT 4: MODERN BENTO (Apple Bento Modular Tiles!) ====================
  } else if (lay === 'modern_bento') {
    bodyContent =
      '<div style="position:relative;z-index:3;flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:16px;">' +
        // Tile 1: Student Name Hero + Mascot
        '<div style="background:' + pal.cardBg + ';border:2.5px solid ' + pal.cardBorder + ';border-radius:30px;padding:22px 28px;display:flex;align-items:center;gap:22px;box-shadow:0 12px 28px rgba(0,0,0,0.12);">' +
          makeMascot(154) +
          '<div style="flex:1;min-width:0;text-align:right;">' +
            '<div style="font-size:21px;font-weight:800;color:' + cardBodyInk + ';margin-bottom:4px;">' + esc(subStr) + '</div>' +
            '<h2 class="ab-editable"' + ce + ' style="margin:0 0 6px;font-size:' + fitNameFontSize(r.studentName, 64) + 'px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + cardTitleInk + ';line-height:1.14;">' + esc(r.studentName) + '</h2>' +
            '<div class="ab-editable"' + ce + ' style="font-size:24px;font-weight:800;color:' + pal.accent + ';">📘 ' + esc(r.examTitle) + '</div>' +
          '</div>' +
        '</div>' +
        // Tile 2 & 3: Twin Metric Tiles
        '<div style="display:grid;grid-template-columns:1.15fr 0.85fr;gap:16px;">' +
          '<div style="background:' + pal.cardBg + ';border:3px solid ' + tier.meterColor + ';border-radius:28px;padding:20px 24px;display:flex;flex-direction:column;justify-content:center;gap:10px;">' +
            (params.hideScore
              ? '<div style="font-size:38px;font-weight:900;color:' + tier.meterColor + ';">' + esc(gradeTxt) + '</div>'
              : '<div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;">' +
                  '<span style="font-size:76px;font-weight:900;line-height:0.95;color:' + tier.meterColor + ';"><bdi dir="ltr">' + pct + '%</bdi></span>' +
                  '<span style="padding:6px 18px;border-radius:999px;background:' + tier.meterColor + ';color:' + meterBtnInk + ';font-size:25px;font-weight:900;"><bdi dir="ltr">' + esc(markFrac) + '</bdi></span>' +
                '</div>') +
            meterBarHtml() +
          '</div>' +
          '<div style="background:' + pal.cardBg + ';border:2.5px solid ' + pal.accent + ';border-radius:28px;padding:20px 22px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;">' +
            '<div style="display:flex;gap:4px;">' + starsHtml(36) + '</div>' +
            '<div style="font-size:23px;font-weight:900;color:' + cardTitleInk + ';">' + esc(tier.badgeText) + '</div>' +
            '<div style="font-size:20px;font-weight:800;color:' + cardBodyInk + ';">' + esc(gradeTxt) + '</div>' +
          '</div>' +
        '</div>' +
        // Tile 4: Praise Card
        '<div style="flex:1;background:' + pal.cardBg + ';border:2.5px solid ' + pal.cardBorder + ';border-right:10px solid ' + pal.accent + ';border-radius:28px;padding:22px 28px;display:flex;align-items:center;">' +
          '<p class="ab-editable"' + ce + ' style="margin:0;font-size:26px;font-weight:700;color:' + cardBodyInk + ';line-height:1.6;">' + esc(praiseStr) + '</p>' +
        '</div>' +
      '</div>';

  // ==================== LAYOUT 5: GROWTH JOURNEY (4-Step Visual Milestone Ladder!) ====================
  } else if (lay === 'growth_journey') {
    const steps = [
      { lbl: 'انطلاق', min: 0 },
      { lbl: 'تقدّم',  min: 50 },
      { lbl: 'امتياز', min: 75 },
      { lbl: 'قمّة',   min: 90 }
    ];
    const ladderHtml =
      '<div style="width:100%;max-width:820px;display:grid;grid-template-columns:repeat(4,1fr);gap:10px;">' +
      steps.map((st, idx) => {
        const lit = pct >= st.min;
        const bgS = lit ? tier.meterColor : 'rgba(148,163,184,0.18)';
        const inkS = lit ? meterBtnInk : cardBodyInk;
        return '<div style="padding:10px 8px;border-radius:16px;background:' + bgS + ';color:' + inkS + ';font-size:21px;font-weight:900;text-align:center;border:2px solid ' + (lit ? tier.meterColor : 'rgba(148,163,184,0.3)') + ';">' + (idx + 1) + '. ' + st.lbl + (lit ? ' ✓' : '') + '</div>';
      }).join('') +
      '</div>';

    bodyContent =
      '<div style="position:relative;z-index:3;flex:1;background:' + pal.cardBg + ';border:3px solid ' + tier.meterColor + ';border-radius:38px;padding:26px 34px;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;text-align:center;gap:12px;box-shadow:0 18px 44px rgba(0,0,0,0.15);">' +
        makeMascot(168) +
        '<h2 class="ab-editable"' + ce + ' style="margin:0;font-size:' + nameSz + 'px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + cardTitleInk + ';line-height:1.14;">' + esc(r.studentName) + '</h2>' +
        '<div class="ab-editable"' + ce + ' style="font-size:25px;font-weight:800;color:' + pal.accent + ';">📘 ' + esc(r.examTitle) + '</div>' +
        scorePlaqueHtml +
        ladderHtml +
        '<p class="ab-editable"' + ce + ' style="margin:0;max-width:800px;font-size:25px;font-weight:700;color:' + cardBodyInk + ';line-height:1.58;">' + esc(praiseStr) + '</p>' +
      '</div>';

  // ==================== LAYOUT 6, 7, 8: ROYAL CENTERPIECE / LUXURY DIPLOMA / ANDALUS ARCHWAY ====================
  } else {
    const isDiploma = lay === 'luxury_diploma';
    const isArch = lay === 'andalus_archway';
    const cardBorderCss = isDiploma
      ? '4px double ' + pal.accent
      : isArch
        ? '3px solid ' + pal.accent
        : '3px solid ' + pal.accent;
    const cardRadCss = isArch ? '140px 140px 36px 36px' : (isDiploma ? '24px' : '42px');

    bodyContent =
      '<div style="position:relative;z-index:3;flex:1;background:' + pal.cardBg + ';border:' + cardBorderCss + ';border-radius:' + cardRadCss + ';padding:' + (isArch ? '30px 38px 26px' : '28px 38px') + ';display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;text-align:center;gap:10px;box-shadow:0 20px 50px rgba(0,0,0,0.16);">' +
        makeMascot(178) +
        '<div style="font-size:22px;font-weight:800;color:' + cardBodyInk + ';">' + esc(subStr) + '</div>' +
        '<h2 class="ab-editable"' + ce + ' style="margin:0;font-size:' + nameSz + 'px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + cardTitleInk + ';line-height:1.14;">' + esc(r.studentName) + '</h2>' +
        '<div class="ab-editable"' + ce + ' style="padding:6px 24px;border-radius:999px;background:' + pal.accentSoft + ';color:' + cardTitleInk + ';font-size:25px;font-weight:800;">📘 ' + esc(r.examTitle) + '</div>' +
        scorePlaqueHtml +
        '<p class="ab-editable"' + ce + ' style="margin:0;max-width:800px;font-size:25px;font-weight:700;color:' + cardBodyInk + ';line-height:1.58;">' + esc(praiseStr) + '</p>' +
      '</div>';
  }

  // Rule 14 & 23: Safe-Zone padding 52px & letter-spacing: 0 on ALL Arabic typography!
  const html =
    '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;letter-spacing:0;font-family:Cairo,sans-serif;background:linear-gradient(155deg,' + pal.bg + ' 0%,' + pal.bg2 + ' 100%);color:' + outerTitleInk + ';padding:46px 52px 42px;display:flex;flex-direction:column;justify-content:space-between;gap:18px;overflow:hidden;">' +
    buildSafeFrameSvg(design.frame, pal, W, H) +
    mastheadHtml +
    bodyContent +
    footerHtml +
    '</div>';

  return { html, W, H };
}

export function smartMatchAwardCombo(pctRaw: number, examTitle: string, levelId?: string): {
  designId: string;
  paletteId: string;
  mascotId: AwardMascotId;
  summary: string;
} {
  const pct = Math.max(0, Math.min(100, Math.round(Number(pctRaw) || 0)));
  const txt = String(examTitle || '').toLowerCase();

  if (pct < 65) {
    const pool = AWARD_DESIGNS_100.filter((d) => d.family === 'growth' || d.family === 'animals');
    const pick = pool[Math.floor(Math.random() * pool.length)] || AWARD_DESIGNS_100[60];
    return {
      designId: pick.id,
      paletteId: pick.defaultPalette,
      mascotId: pct < 50 ? 'bunny' : 'panda',
      summary: 'بطاقة تشجيع هادئ وصعود (' + pick.name + ')'
    };
  }
  if (/قرآن|تجويد|تلاوة|حفظ|توحيد|عقيدة|فقه|ذبح|دعاء|شرك|نذر/.test(txt)) {
    const pool = AWARD_DESIGNS_100.filter((d) => d.family === 'quran' || d.family === 'royal');
    const pick = pool[Math.floor(Math.random() * pool.length)] || AWARD_DESIGNS_100[40];
    return {
      designId: pick.id,
      paletteId: pick.defaultPalette,
      mascotId: pct >= 95 ? 'lion' : (pct >= 85 ? 'falcon' : 'lantern'),
      summary: 'تكريم إسلامي متوازن (' + pick.name + ')'
    };
  }
  if (levelId === 'L1') {
    const pool = AWARD_DESIGNS_100.filter((d) => d.family === 'kids' || d.family === 'animals');
    const pick = pool[Math.floor(Math.random() * pool.length)] || AWARD_DESIGNS_100[10];
    return {
      designId: pick.id,
      paletteId: pick.defaultPalette,
      mascotId: pick.defaultMascot,
      summary: 'تصميم كرتوني مبهج للبراعم (' + pick.name + ')'
    };
  }
  const pool = AWARD_DESIGNS_100.filter((d) => d.family === 'royal' || d.family === 'trophy' || d.family === 'modern');
  const pick = pool[Math.floor(Math.random() * pool.length)] || AWARD_DESIGNS_100[0];
  return {
    designId: pick.id,
    paletteId: pick.defaultPalette,
    mascotId: pct >= 95 ? 'lion' : 'falcon',
    summary: 'تكريم احترافي متوافق مع العلامة (' + pick.name + ')'
  };
}

export async function generateAwardPraiseWithAI(params: {
  studentName: string;
  examTitle: string;
  score: number;
  totalPoints: number;
  percentage: number;
  onProgress?: (m: string) => void;
}): Promise<string> {
  const tier = resolveScoreTierVisual(params.percentage);
  const fem = isFeminineArabicStudent(params.studentName);
  const prompt =
    'أنت معلم عربي تربوي خبير في منهجية عقلية النمو (Growth Mindset). اكتب عبارة تكريم وتشجيع عربية فصيحة موجزة جداً (10 إلى 16 كلمة فقط، سطر واحد أو سطران كحد أقصى):\n' +
    '- اسم الطالب/ة: ' + params.studentName + (fem ? ' (مؤنث — خاطبها بصيغة المؤنث: بارك الله فيكِ، جهودكِ)' : ' (مذكر)') + '\n' +
    '- الاختبار: ' + params.examTitle + '\n' +
    '- العلامة الحقيقية: ' + params.score + ' من ' + params.totalPoints + ' (' + params.percentage + '%)\n' +
    '- المستوى التربوي: ' + tier.badgeText + '\n' +
    'قواعد صارمة: امدح الجهد والاستراتيجية لا الذكاء الفطري؛ أرجع العبارة العربية فقط بلا علامات تنصيص ولا مقدمات.';
  const res = await callGeminiSmart([{ text: prompt }], {
    isJson: false,
    maxTokens: 160,
    temperature: 0.45,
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
  const tier = resolveScoreTierVisual(params.percentage);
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
