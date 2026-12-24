import { callGeminiSmart, generateImageWithGemini } from '../ai/gemini-engine';
import { CARD_PALETTES_100, getCardPaletteById, type CardPalette100 } from '../cards/card-palettes-100';
import { appState, esc, resolveGradeLabel } from '../core/state';
import type { LevelId, StudentResult } from '../core/types';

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
  | 'hero_card'
  | 'split_badge'
  | 'ribbon_crest'
  | 'floating_cloud'
  | 'diploma_frame'
  | 'bold_score_hero'
  | 'medal_showcase'
  | 'storybook_arch';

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
  subHint: string;
  starsFilled: number;
  meterColor: string;
  meterGlow: string;
  autoMascot: Exclude<AwardMascotId, 'auto'>;
  defaultPraise: string;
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
    "layout": "hero_card",
    "frame": "ornate_double",
    "defaultMascot": "lion",
    "defaultPalette": "emerald_andalus"
  },
  {
    "id": "aw_002",
    "name": "وسام التاج الذهبي",
    "family": "royal",
    "icon": "👑",
    "layout": "medal_showcase",
    "frame": "sunburst_rays",
    "defaultMascot": "crown",
    "defaultPalette": "obsidian_gold"
  },
  {
    "id": "aw_003",
    "name": "إكليل الغار الأندلسي",
    "family": "royal",
    "icon": "👑",
    "layout": "ribbon_crest",
    "frame": "andalus_arch",
    "defaultMascot": "falcon",
    "defaultPalette": "p011"
  },
  {
    "id": "aw_004",
    "name": "دبلوم القصر الفاخر",
    "family": "royal",
    "icon": "👑",
    "layout": "diploma_frame",
    "frame": "ornate_double",
    "defaultMascot": "trophy",
    "defaultPalette": "royal_sand_c"
  },
  {
    "id": "aw_005",
    "name": "شهادة الإنجاز الماسي",
    "family": "royal",
    "icon": "👑",
    "layout": "bold_score_hero",
    "frame": "geometric_grid",
    "defaultMascot": "star",
    "defaultPalette": "cobalt_apple"
  },
  {
    "id": "aw_006",
    "name": "درع الفخر الأكاديمي",
    "family": "royal",
    "icon": "👑",
    "layout": "split_badge",
    "frame": "clean_ribbon",
    "defaultMascot": "lion",
    "defaultPalette": "p014"
  },
  {
    "id": "aw_007",
    "name": "شهادة فرسان التميّز",
    "family": "royal",
    "icon": "👑",
    "layout": "ribbon_crest",
    "frame": "sunburst_rays",
    "defaultMascot": "falcon",
    "defaultPalette": "crimson_gold"
  },
  {
    "id": "aw_008",
    "name": "مخطوطة المجد العلمي",
    "family": "royal",
    "icon": "👑",
    "layout": "diploma_frame",
    "frame": "andalus_arch",
    "defaultMascot": "crown",
    "defaultPalette": "p018"
  },
  {
    "id": "aw_009",
    "name": "ميدالية الشرف الرفيع",
    "family": "royal",
    "icon": "👑",
    "layout": "medal_showcase",
    "frame": "botanical_laurel",
    "defaultMascot": "trophy",
    "defaultPalette": "p021"
  },
  {
    "id": "aw_010",
    "name": "شهادة الإتقان الأعلى",
    "family": "royal",
    "icon": "👑",
    "layout": "hero_card",
    "frame": "ornate_double",
    "defaultMascot": "star",
    "defaultPalette": "p012"
  },
  {
    "id": "aw_011",
    "name": "أسد التفوّق الشجاع",
    "family": "animals",
    "icon": "🦁",
    "layout": "storybook_arch",
    "frame": "sunburst_rays",
    "defaultMascot": "lion",
    "defaultPalette": "p016"
  },
  {
    "id": "aw_012",
    "name": "صقر القمّة المحلّق",
    "family": "animals",
    "icon": "🦁",
    "layout": "hero_card",
    "frame": "clean_ribbon",
    "defaultMascot": "falcon",
    "defaultPalette": "p031"
  },
  {
    "id": "aw_013",
    "name": "بومة الحكمة الذكية",
    "family": "animals",
    "icon": "🦁",
    "layout": "split_badge",
    "frame": "geometric_grid",
    "defaultMascot": "owl",
    "defaultPalette": "p061"
  },
  {
    "id": "aw_014",
    "name": "ثعلب الذكاء والنباهة",
    "family": "animals",
    "icon": "🦁",
    "layout": "floating_cloud",
    "frame": "stars_confetti",
    "defaultMascot": "fox",
    "defaultPalette": "p041"
  },
  {
    "id": "aw_015",
    "name": "باندا المثابرة اللطيف",
    "family": "animals",
    "icon": "🦁",
    "layout": "floating_cloud",
    "frame": "botanical_laurel",
    "defaultMascot": "panda",
    "defaultPalette": "p024"
  },
  {
    "id": "aw_016",
    "name": "دولفين الإبداع المرن",
    "family": "animals",
    "icon": "🦁",
    "layout": "storybook_arch",
    "frame": "cosmic_orbits",
    "defaultMascot": "dolphin",
    "defaultPalette": "p033"
  },
  {
    "id": "aw_017",
    "name": "غزال السرعة والرشاقة",
    "family": "animals",
    "icon": "🦁",
    "layout": "ribbon_crest",
    "frame": "botanical_laurel",
    "defaultMascot": "gazelle",
    "defaultPalette": "p025"
  },
  {
    "id": "aw_018",
    "name": "أرنب البراعم السعيد",
    "family": "animals",
    "icon": "🦁",
    "layout": "floating_cloud",
    "frame": "stars_confetti",
    "defaultMascot": "bunny",
    "defaultPalette": "p085"
  },
  {
    "id": "aw_019",
    "name": "سلحفاة الصبر والثبات",
    "family": "animals",
    "icon": "🦁",
    "layout": "storybook_arch",
    "frame": "botanical_laurel",
    "defaultMascot": "turtle",
    "defaultPalette": "p029"
  },
  {
    "id": "aw_020",
    "name": "نجوم الغابة المتفوقة",
    "family": "animals",
    "icon": "🦁",
    "layout": "bold_score_hero",
    "frame": "stars_confetti",
    "defaultMascot": "lion",
    "defaultPalette": "p082"
  },
  {
    "id": "aw_021",
    "name": "حديقة البراعم السعيدة",
    "family": "kids",
    "icon": "🎈",
    "layout": "floating_cloud",
    "frame": "stars_confetti",
    "defaultMascot": "bunny",
    "defaultPalette": "kids_sunshine"
  },
  {
    "id": "aw_022",
    "name": "بالونات النجاح والفرح",
    "family": "kids",
    "icon": "🎈",
    "layout": "storybook_arch",
    "frame": "stars_confetti",
    "defaultMascot": "star",
    "defaultPalette": "p083"
  },
  {
    "id": "aw_023",
    "name": "قوس الفرح التعليمي",
    "family": "kids",
    "icon": "🎈",
    "layout": "hero_card",
    "frame": "sunburst_rays",
    "defaultMascot": "panda",
    "defaultPalette": "p081"
  },
  {
    "id": "aw_024",
    "name": "نجوم البطل الصغير",
    "family": "kids",
    "icon": "🎈",
    "layout": "medal_showcase",
    "frame": "stars_confetti",
    "defaultMascot": "lion",
    "defaultPalette": "p084"
  },
  {
    "id": "aw_025",
    "name": "مغامرة القمر والنجوم",
    "family": "kids",
    "icon": "🎈",
    "layout": "floating_cloud",
    "frame": "cosmic_orbits",
    "defaultMascot": "rocket",
    "defaultPalette": "p086"
  },
  {
    "id": "aw_026",
    "name": "بطاقة البطل المشجّعة",
    "family": "kids",
    "icon": "🎈",
    "layout": "bold_score_hero",
    "frame": "clean_ribbon",
    "defaultMascot": "fox",
    "defaultPalette": "p087"
  },
  {
    "id": "aw_027",
    "name": "سحابة التفوّق المرحة",
    "family": "kids",
    "icon": "🎈",
    "layout": "floating_cloud",
    "frame": "stars_confetti",
    "defaultMascot": "dolphin",
    "defaultPalette": "p088"
  },
  {
    "id": "aw_028",
    "name": "تاج الأمير الصغير",
    "family": "kids",
    "icon": "🎈",
    "layout": "ribbon_crest",
    "frame": "sunburst_rays",
    "defaultMascot": "crown",
    "defaultPalette": "p089"
  },
  {
    "id": "aw_029",
    "name": "حكاية نجاح جميلة",
    "family": "kids",
    "icon": "🎈",
    "layout": "storybook_arch",
    "frame": "botanical_laurel",
    "defaultMascot": "sprout",
    "defaultPalette": "p090"
  },
  {
    "id": "aw_030",
    "name": "بستان الأزهار المشرق",
    "family": "kids",
    "icon": "🎈",
    "layout": "hero_card",
    "frame": "stars_confetti",
    "defaultMascot": "bunny",
    "defaultPalette": "p056"
  },
  {
    "id": "aw_031",
    "name": "صاروخ القمّة الفضائي",
    "family": "space",
    "icon": "🚀",
    "layout": "hero_card",
    "frame": "cosmic_orbits",
    "defaultMascot": "rocket",
    "defaultPalette": "royal_night"
  },
  {
    "id": "aw_032",
    "name": "رائد المجرّة العلمي",
    "family": "space",
    "icon": "🚀",
    "layout": "bold_score_hero",
    "frame": "cosmic_orbits",
    "defaultMascot": "star",
    "defaultPalette": "p034"
  },
  {
    "id": "aw_033",
    "name": "كوكب التميّز المضيء",
    "family": "space",
    "icon": "🚀",
    "layout": "medal_showcase",
    "frame": "cosmic_orbits",
    "defaultMascot": "rocket",
    "defaultPalette": "p066"
  },
  {
    "id": "aw_034",
    "name": "رحلة النجوم الساطعة",
    "family": "space",
    "icon": "🚀",
    "layout": "storybook_arch",
    "frame": "stars_confetti",
    "defaultMascot": "falcon",
    "defaultPalette": "p038"
  },
  {
    "id": "aw_035",
    "name": "شهاب الإبداع السريع",
    "family": "space",
    "icon": "🚀",
    "layout": "split_badge",
    "frame": "cosmic_orbits",
    "defaultMascot": "star",
    "defaultPalette": "p070"
  },
  {
    "id": "aw_036",
    "name": "محطة العباقرة 2027",
    "family": "space",
    "icon": "🚀",
    "layout": "bold_score_hero",
    "frame": "geometric_grid",
    "defaultMascot": "owl",
    "defaultPalette": "p095"
  },
  {
    "id": "aw_037",
    "name": "مدار الإتقان الفضائي",
    "family": "space",
    "icon": "🚀",
    "layout": "ribbon_crest",
    "frame": "cosmic_orbits",
    "defaultMascot": "rocket",
    "defaultPalette": "p062"
  },
  {
    "id": "aw_038",
    "name": "قمر الهداية المضيء",
    "family": "space",
    "icon": "🚀",
    "layout": "hero_card",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p096"
  },
  {
    "id": "aw_039",
    "name": "نجم الفجر المتألّق",
    "family": "space",
    "icon": "🚀",
    "layout": "medal_showcase",
    "frame": "sunburst_rays",
    "defaultMascot": "star",
    "defaultPalette": "p014"
  },
  {
    "id": "aw_040",
    "name": "فضاء الأبطال الرقمي",
    "family": "space",
    "icon": "🚀",
    "layout": "split_badge",
    "frame": "cosmic_orbits",
    "defaultMascot": "trophy",
    "defaultPalette": "p099"
  },
  {
    "id": "aw_041",
    "name": "تاج الحفظ والتلاوة",
    "family": "quran",
    "icon": "📖",
    "layout": "ribbon_crest",
    "frame": "andalus_arch",
    "defaultMascot": "crown",
    "defaultPalette": "emerald_andalus"
  },
  {
    "id": "aw_042",
    "name": "قنديل العلم والنور",
    "family": "quran",
    "icon": "📖",
    "layout": "storybook_arch",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p022"
  },
  {
    "id": "aw_043",
    "name": "محراب التميّز والإتقان",
    "family": "quran",
    "icon": "📖",
    "layout": "diploma_frame",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p027"
  },
  {
    "id": "aw_044",
    "name": "وسام التجويد المتقن",
    "family": "quran",
    "icon": "📖",
    "layout": "medal_showcase",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "p011"
  },
  {
    "id": "aw_045",
    "name": "روضة الإيمان والعلم",
    "family": "quran",
    "icon": "📖",
    "layout": "hero_card",
    "frame": "botanical_laurel",
    "defaultMascot": "sprout",
    "defaultPalette": "p028"
  },
  {
    "id": "aw_046",
    "name": "بطاقة البركة والتفوّق",
    "family": "quran",
    "icon": "📖",
    "layout": "bold_score_hero",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p021"
  },
  {
    "id": "aw_047",
    "name": "نور الهداية المشرق",
    "family": "quran",
    "icon": "📖",
    "layout": "floating_cloud",
    "frame": "sunburst_rays",
    "defaultMascot": "star",
    "defaultPalette": "p020"
  },
  {
    "id": "aw_048",
    "name": "منارة التوحيد المذهّبة",
    "family": "quran",
    "icon": "📖",
    "layout": "diploma_frame",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "p100"
  },
  {
    "id": "aw_049",
    "name": "إجازة الحفظ المبارك",
    "family": "quran",
    "icon": "📖",
    "layout": "diploma_frame",
    "frame": "andalus_arch",
    "defaultMascot": "trophy",
    "defaultPalette": "p018"
  },
  {
    "id": "aw_050",
    "name": "سراج المتقنين",
    "family": "quran",
    "icon": "📖",
    "layout": "split_badge",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p030"
  },
  {
    "id": "aw_051",
    "name": "بطاقة العلامة العملاقة",
    "family": "modern",
    "icon": "💎",
    "layout": "bold_score_hero",
    "frame": "clean_ribbon",
    "defaultMascot": "trophy",
    "defaultPalette": "royal_sand_c"
  },
  {
    "id": "aw_052",
    "name": "كريستال أبل العصري",
    "family": "modern",
    "icon": "💎",
    "layout": "split_badge",
    "frame": "geometric_grid",
    "defaultMascot": "star",
    "defaultPalette": "cobalt_apple"
  },
  {
    "id": "aw_053",
    "name": "لوحة الإنجاز السويسرية",
    "family": "modern",
    "icon": "💎",
    "layout": "bold_score_hero",
    "frame": "geometric_grid",
    "defaultMascot": "falcon",
    "defaultPalette": "swiss_ivory"
  },
  {
    "id": "aw_054",
    "name": "شارة التقدّم المضيئة",
    "family": "modern",
    "icon": "💎",
    "layout": "medal_showcase",
    "frame": "clean_ribbon",
    "defaultMascot": "rocket",
    "defaultPalette": "p031"
  },
  {
    "id": "aw_055",
    "name": "التميّز الزمردي النقي",
    "family": "modern",
    "icon": "💎",
    "layout": "hero_card",
    "frame": "clean_ribbon",
    "defaultMascot": "trophy",
    "defaultPalette": "p021"
  },
  {
    "id": "aw_056",
    "name": "بطاقة القمّة المشمشية",
    "family": "modern",
    "icon": "💎",
    "layout": "bold_score_hero",
    "frame": "sunburst_rays",
    "defaultMascot": "fox",
    "defaultPalette": "p041"
  },
  {
    "id": "aw_057",
    "name": "الإنجاز الفيروزي 3D",
    "family": "modern",
    "icon": "💎",
    "layout": "split_badge",
    "frame": "clean_ribbon",
    "defaultMascot": "dolphin",
    "defaultPalette": "imperial_teal"
  },
  {
    "id": "aw_058",
    "name": "الأناقة البنفسجية 3D",
    "family": "modern",
    "icon": "💎",
    "layout": "hero_card",
    "frame": "cosmic_orbits",
    "defaultMascot": "owl",
    "defaultPalette": "p061"
  },
  {
    "id": "aw_059",
    "name": "السبورة التحفيزية",
    "family": "modern",
    "icon": "💎",
    "layout": "bold_score_hero",
    "frame": "geometric_grid",
    "defaultMascot": "star",
    "defaultPalette": "slate_chalk"
  },
  {
    "id": "aw_060",
    "name": "لوحة الفخر الذهبية",
    "family": "modern",
    "icon": "💎",
    "layout": "medal_showcase",
    "frame": "ornate_double",
    "defaultMascot": "lion",
    "defaultPalette": "p042"
  },
  {
    "id": "aw_061",
    "name": "بطاقة الصعود المستمر",
    "family": "growth",
    "icon": "🌱",
    "layout": "bold_score_hero",
    "frame": "botanical_laurel",
    "defaultMascot": "sprout",
    "defaultPalette": "p024"
  },
  {
    "id": "aw_062",
    "name": "خطوة شجاعة نحو القمّة",
    "family": "growth",
    "icon": "🌱",
    "layout": "floating_cloud",
    "frame": "botanical_laurel",
    "defaultMascot": "turtle",
    "defaultPalette": "p029"
  },
  {
    "id": "aw_063",
    "name": "بذرة الأمل والنمو",
    "family": "growth",
    "icon": "🌱",
    "layout": "storybook_arch",
    "frame": "botanical_laurel",
    "defaultMascot": "sprout",
    "defaultPalette": "p025"
  },
  {
    "id": "aw_064",
    "name": "همّة لا تستسلم أبداً",
    "family": "growth",
    "icon": "🌱",
    "layout": "hero_card",
    "frame": "sunburst_rays",
    "defaultMascot": "panda",
    "defaultPalette": "p043"
  },
  {
    "id": "aw_065",
    "name": "بطل التحسّن الأكبر",
    "family": "growth",
    "icon": "🌱",
    "layout": "medal_showcase",
    "frame": "sunburst_rays",
    "defaultMascot": "rocket",
    "defaultPalette": "p046"
  },
  {
    "id": "aw_066",
    "name": "أنت قادر على الأعلى",
    "family": "growth",
    "icon": "🌱",
    "layout": "floating_cloud",
    "frame": "stars_confetti",
    "defaultMascot": "bunny",
    "defaultPalette": "p050"
  },
  {
    "id": "aw_067",
    "name": "رحلة التطوّر الهادئة",
    "family": "growth",
    "icon": "🌱",
    "layout": "split_badge",
    "frame": "botanical_laurel",
    "defaultMascot": "turtle",
    "defaultPalette": "p023"
  },
  {
    "id": "aw_068",
    "name": "قريب جداً من القمّة",
    "family": "growth",
    "icon": "🌱",
    "layout": "bold_score_hero",
    "frame": "clean_ribbon",
    "defaultMascot": "gazelle",
    "defaultPalette": "p047"
  },
  {
    "id": "aw_069",
    "name": "إشراقة المحاولة الصادقة",
    "family": "growth",
    "icon": "🌱",
    "layout": "storybook_arch",
    "frame": "sunburst_rays",
    "defaultMascot": "sprout",
    "defaultPalette": "p016"
  },
  {
    "id": "aw_070",
    "name": "وسام الصبر والمثابرة",
    "family": "growth",
    "icon": "🌱",
    "layout": "ribbon_crest",
    "frame": "botanical_laurel",
    "defaultMascot": "panda",
    "defaultPalette": "p026"
  },
  {
    "id": "aw_071",
    "name": "كأس البطولة الذهبي",
    "family": "trophy",
    "icon": "🏆",
    "layout": "medal_showcase",
    "frame": "sunburst_rays",
    "defaultMascot": "trophy",
    "defaultPalette": "obsidian_gold"
  },
  {
    "id": "aw_072",
    "name": "الميدالية الذهبية الأولى",
    "family": "trophy",
    "icon": "🏆",
    "layout": "bold_score_hero",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "p011"
  },
  {
    "id": "aw_073",
    "name": "درع المركز الأول",
    "family": "trophy",
    "icon": "🏆",
    "layout": "ribbon_crest",
    "frame": "sunburst_rays",
    "defaultMascot": "lion",
    "defaultPalette": "crimson_gold"
  },
  {
    "id": "aw_074",
    "name": "وسام الوردة الإبداعي",
    "family": "trophy",
    "icon": "🏆",
    "layout": "medal_showcase",
    "frame": "stars_confetti",
    "defaultMascot": "star",
    "defaultPalette": "p051"
  },
  {
    "id": "aw_075",
    "name": "الكأس الكريستالي اللامع",
    "family": "trophy",
    "icon": "🏆",
    "layout": "hero_card",
    "frame": "cosmic_orbits",
    "defaultMascot": "trophy",
    "defaultPalette": "p036"
  },
  {
    "id": "aw_076",
    "name": "منصة القمّة المشرّفة",
    "family": "trophy",
    "icon": "🏆",
    "layout": "bold_score_hero",
    "frame": "clean_ribbon",
    "defaultMascot": "falcon",
    "defaultPalette": "p032"
  },
  {
    "id": "aw_077",
    "name": "خاتم التميّز الملكي",
    "family": "trophy",
    "icon": "🏆",
    "layout": "medal_showcase",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "p055"
  },
  {
    "id": "aw_078",
    "name": "شريط النصر والتفوّق",
    "family": "trophy",
    "icon": "🏆",
    "layout": "ribbon_crest",
    "frame": "clean_ribbon",
    "defaultMascot": "trophy",
    "defaultPalette": "p053"
  },
  {
    "id": "aw_079",
    "name": "وسام الأمانة والنزاهة",
    "family": "trophy",
    "icon": "🏆",
    "layout": "split_badge",
    "frame": "ornate_double",
    "defaultMascot": "owl",
    "defaultPalette": "p017"
  },
  {
    "id": "aw_080",
    "name": "كأس التفوّق الشامل",
    "family": "trophy",
    "icon": "🏆",
    "layout": "hero_card",
    "frame": "sunburst_rays",
    "defaultMascot": "trophy",
    "defaultPalette": "p094"
  },
  {
    "id": "aw_081",
    "name": "عبقري الرياضيات والمنطق",
    "family": "subjects",
    "icon": "📚",
    "layout": "split_badge",
    "frame": "geometric_grid",
    "defaultMascot": "owl",
    "defaultPalette": "p032"
  },
  {
    "id": "aw_082",
    "name": "فارس اللغة العربية",
    "family": "subjects",
    "icon": "📚",
    "layout": "diploma_frame",
    "frame": "andalus_arch",
    "defaultMascot": "falcon",
    "defaultPalette": "p013"
  },
  {
    "id": "aw_083",
    "name": "عالم العلوم المبدع",
    "family": "subjects",
    "icon": "📚",
    "layout": "hero_card",
    "frame": "cosmic_orbits",
    "defaultMascot": "rocket",
    "defaultPalette": "p033"
  },
  {
    "id": "aw_084",
    "name": "بطل العقيدة والفقه",
    "family": "subjects",
    "icon": "📚",
    "layout": "ribbon_crest",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p021"
  },
  {
    "id": "aw_085",
    "name": "نجم التلاوة والتجويد",
    "family": "subjects",
    "icon": "📚",
    "layout": "medal_showcase",
    "frame": "andalus_arch",
    "defaultMascot": "crown",
    "defaultPalette": "emerald_andalus"
  },
  {
    "id": "aw_086",
    "name": "مبدع الخط والإملاء",
    "family": "subjects",
    "icon": "📚",
    "layout": "storybook_arch",
    "frame": "ornate_double",
    "defaultMascot": "gazelle",
    "defaultPalette": "p075"
  },
  {
    "id": "aw_087",
    "name": "بطل الحساب السريع",
    "family": "subjects",
    "icon": "📚",
    "layout": "bold_score_hero",
    "frame": "geometric_grid",
    "defaultMascot": "fox",
    "defaultPalette": "p039"
  },
  {
    "id": "aw_088",
    "name": "نجم القراءة والفهم",
    "family": "subjects",
    "icon": "📚",
    "layout": "floating_cloud",
    "frame": "botanical_laurel",
    "defaultMascot": "panda",
    "defaultPalette": "p076"
  },
  {
    "id": "aw_089",
    "name": "عبقري التجارب العلمية",
    "family": "subjects",
    "icon": "📚",
    "layout": "split_badge",
    "frame": "geometric_grid",
    "defaultMascot": "dolphin",
    "defaultPalette": "p035"
  },
  {
    "id": "aw_090",
    "name": "فارس اللغات والتعبير",
    "family": "subjects",
    "icon": "📚",
    "layout": "hero_card",
    "frame": "clean_ribbon",
    "defaultMascot": "star",
    "defaultPalette": "p064"
  },
  {
    "id": "aw_091",
    "name": "دبلوم هارفارد الكلاسيكي",
    "family": "diploma",
    "icon": "📜",
    "layout": "diploma_frame",
    "frame": "ornate_double",
    "defaultMascot": "trophy",
    "defaultPalette": "p052"
  },
  {
    "id": "aw_092",
    "name": "دبلوم أكسفورد الملكي",
    "family": "diploma",
    "icon": "📜",
    "layout": "diploma_frame",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "p014"
  },
  {
    "id": "aw_093",
    "name": "شهادة الأندلس المذهّبة",
    "family": "diploma",
    "icon": "📜",
    "layout": "diploma_frame",
    "frame": "andalus_arch",
    "defaultMascot": "lantern",
    "defaultPalette": "p100"
  },
  {
    "id": "aw_094",
    "name": "شهادة الياسمين الدمشقي",
    "family": "diploma",
    "icon": "📜",
    "layout": "diploma_frame",
    "frame": "botanical_laurel",
    "defaultMascot": "sprout",
    "defaultPalette": "p012"
  },
  {
    "id": "aw_095",
    "name": "دبلوم الزمرد الأعلى",
    "family": "diploma",
    "icon": "📜",
    "layout": "diploma_frame",
    "frame": "ornate_double",
    "defaultMascot": "crown",
    "defaultPalette": "p022"
  },
  {
    "id": "aw_096",
    "name": "وثيقة التفوّق الرسمية",
    "family": "diploma",
    "icon": "📜",
    "layout": "diploma_frame",
    "frame": "clean_ribbon",
    "defaultMascot": "trophy",
    "defaultPalette": "p072"
  },
  {
    "id": "aw_097",
    "name": "شهادة شكر ولي الأمر",
    "family": "diploma",
    "icon": "📜",
    "layout": "ribbon_crest",
    "frame": "botanical_laurel",
    "defaultMascot": "sprout",
    "defaultPalette": "p054"
  },
  {
    "id": "aw_098",
    "name": "وسام الحضور والالتزام",
    "family": "diploma",
    "icon": "📜",
    "layout": "split_badge",
    "frame": "clean_ribbon",
    "defaultMascot": "gazelle",
    "defaultPalette": "p048"
  },
  {
    "id": "aw_099",
    "name": "شهادة الترقية للأعلى",
    "family": "diploma",
    "icon": "📜",
    "layout": "bold_score_hero",
    "frame": "sunburst_rays",
    "defaultMascot": "rocket",
    "defaultPalette": "p019"
  },
  {
    "id": "aw_100",
    "name": "الشهادة الأكاديمية النقية",
    "family": "diploma",
    "icon": "📜",
    "layout": "diploma_frame",
    "frame": "geometric_grid",
    "defaultMascot": "owl",
    "defaultPalette": "p080"
  }
];

export function getAwardDesignById(id: string): AwardDesign100 {
  return AWARD_DESIGNS_100.find((d) => d.id === id) || AWARD_DESIGNS_100[0];
}

/**
 * Research-backed 5-Tier Visual Score Signaling (Growth Mindset + Goal-Gradient Effect):
 * - Visually distinguishes high vs good vs low scores at a glance!
 * - Celebrates excellence at 95–100% without inflating low scores or shaming struggling students.
 */
export function resolveScoreTierVisual(pctRaw: number): ScoreTierVisual {
  const pct = Math.max(0, Math.min(100, Math.round(Number(pctRaw) || 0)));
  if (pct >= 95) {
    return {
      tier: 5,
      badgeText: '👑 قمة التفوّق والإتقان',
      subHint: 'أداء استثنائي يبعث على الفخر',
      starsFilled: 5,
      meterColor: '#10B981',
      meterGlow: 'rgba(16,185,129,0.35)',
      autoMascot: 'lion',
      defaultPraise: 'ما شاء الله! قمة في الإتقان وهمّة عالية تستحق كل الفخر؛ نفع الله بك وبعلمك وثبّت خطاك.',
      aiScenePrompt: 'celebratory golden sunburst fireworks and royal victory aura'
    };
  }
  if (pct >= 85) {
    return {
      tier: 4,
      badgeText: '🌟 امتياز وتفوّق مشرّف',
      subHint: 'خطوة صغيرة تفصلك عن العلامة الكاملة',
      starsFilled: 4.5,
      meterColor: '#059669',
      meterGlow: 'rgba(5,150,105,0.32)',
      autoMascot: 'falcon',
      defaultPraise: 'أداء ممتاز يدل على فهم متين واجتهاد واعٍ؛ بارك الله في خطواتك وإلى مزيد من التألّق.',
      aiScenePrompt: 'bright triumphant sunlit sky with soaring upward energy'
    };
  }
  if (pct >= 70) {
    return {
      tier: 3,
      badgeText: '🚀 تقدّم رائع وهمّة صاعدة',
      subHint: 'إنجاز طيّب ومسار واضح نحو الامتياز',
      starsFilled: 4,
      meterColor: '#0284C7',
      meterGlow: 'rgba(2,132,199,0.32)',
      autoMascot: 'fox',
      defaultPraise: 'جهد طيّب ونتيجة مشجّعة تُظهر تقدّماً واضحاً؛ بمراجعة النقاط القليلة المتبقية ستبلغ القمّة بإذن الله.',
      aiScenePrompt: 'cheerful bright morning sky with encouraging upward sparkles'
    };
  }
  if (pct >= 50) {
    return {
      tier: 2,
      badgeText: '🌱 بداية طيبة — قادر على الأعلى',
      subHint: 'نجاح أوّلي وبذرة صعود قوية',
      starsFilled: 3,
      meterColor: '#D97706',
      meterGlow: 'rgba(217,119,6,0.30)',
      autoMascot: 'panda',
      defaultPraise: 'خطوة طيبة ومحاولة صادقة؛ نؤمن بقدرتك على تحقيق علامة أعلى في الاختبار القادم بمراجعة هادئة ومنظّمة.',
      aiScenePrompt: 'warm encouraging sunlit garden with gentle growing sprout energy'
    };
  }
  return {
    tier: 1,
    badgeText: '💪 محاولة شجاعة — القادم أجمل',
    subHint: 'كل نجاح كبير يبدأ بخطوة تعلّم صادقة',
    starsFilled: 2,
    meterColor: '#EA580C',
    meterGlow: 'rgba(234,88,12,0.28)',
    autoMascot: 'bunny',
    defaultPraise: 'فخورون بشجاعتك في خوض الاختبار وعدم التراجع؛ هذه البداية فرصة ثمينة لمراجعة الدرس معاً والعودة أقوى بإذن الله.',
    aiScenePrompt: 'warm gentle comforting pastel sunrise garden symbolizing fresh growth and hope'
  };
}

let awSvgSeq = 0;
function uid(): string {
  awSvgSeq = (awSvgSeq + 1) % 999999;
  return 'm' + awSvgSeq;
}

/**
 * 16 Original, Expressive, Cute Cartoon Animal & Creative Mascot SVGs
 * 100% offline, crisp at 8K, zero broken images, family-friendly & joyful!
 */
export function buildCartoonMascotSvg(mascot: Exclude<AwardMascotId, 'auto'>, size = 186): string {
  const u = uid();
  const wrap = (inner: string, bg1: string, bg2: string, ring = '#F5C451') =>
    '<svg width="' + size + '" height="' + size + '" viewBox="0 0 200 200" style="display:block;margin:0 auto;filter:drop-shadow(0 12px 24px rgba(0,0,0,0.22));" aria-hidden="true">' +
    '<defs><radialGradient id="mb_' + u + '" cx="35%" cy="25%" r="75%"><stop offset="0%" stop-color="' + bg1 + '"/><stop offset="100%" stop-color="' + bg2 + '"/></radialGradient></defs>' +
    '<circle cx="100" cy="100" r="92" fill="url(#mb_' + u + ')" stroke="' + ring + '" stroke-width="6"/>' +
    '<circle cx="100" cy="100" r="83" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-dasharray="6 5"/>' +
    inner +
    '</svg>';

  if (mascot === 'lion') {
    return wrap(
      // Fluffy golden mane petals
      '<circle cx="100" cy="108" r="56" fill="#D97706"/>' +
      '<circle cx="62" cy="76" r="22" fill="#B45309"/><circle cx="138" cy="76" r="22" fill="#B45309"/>' +
      '<circle cx="52" cy="112" r="22" fill="#B45309"/><circle cx="148" cy="112" r="22" fill="#B45309"/>' +
      '<circle cx="72" cy="144" r="22" fill="#B45309"/><circle cx="128" cy="144" r="22" fill="#B45309"/>' +
      // Cute ears & face
      '<circle cx="68" cy="74" r="15" fill="#FBBF24"/><circle cx="68" cy="74" r="8" fill="#FDE68A"/>' +
      '<circle cx="132" cy="74" r="15" fill="#FBBF24"/><circle cx="132" cy="74" r="8" fill="#FDE68A"/>' +
      '<circle cx="100" cy="108" r="42" fill="#FCD34D"/>' +
      // Royal little crown on head
      '<path d="M74 62 L80 38 L93 52 L100 32 L107 52 L120 38 L126 62 Z" fill="#F59E0B" stroke="#FFFBEB" stroke-width="3" stroke-linejoin="round"/>' +
      // Happy eyes & cheeks
      '<circle cx="84" cy="102" r="6" fill="#1E293B"/><circle cx="86" cy="100" r="2.2" fill="#FFFFFF"/>' +
      '<circle cx="116" cy="102" r="6" fill="#1E293B"/><circle cx="118" cy="100" r="2.2" fill="#FFFFFF"/>' +
      '<ellipse cx="73" cy="115" rx="7" ry="4.5" fill="#FB7185" opacity="0.55"/>' +
      '<ellipse cx="127" cy="115" rx="7" ry="4.5" fill="#FB7185" opacity="0.55"/>' +
      // Snout & big proud smile
      '<ellipse cx="100" cy="120" rx="18" ry="13" fill="#FFFBEB"/>' +
      '<polygon points="94,113 106,113 100,120" fill="#92400E"/>' +
      '<path d="M90 124 Q100 133 110 124" fill="none" stroke="#78350F" stroke-width="3.5" stroke-linecap="round"/>',
      '#FEF3C7', '#FDE68A', '#F59E0B'
    );
  }
  if (mascot === 'falcon') {
    return wrap(
      // Spread proud wings
      '<path d="M26 105 Q55 62 96 96 L88 134 Q52 124 26 105 Z" fill="#92400E"/>' +
      '<path d="M174 105 Q145 62 104 96 L112 134 Q148 124 174 105 Z" fill="#92400E"/>' +
      '<path d="M36 112 Q62 84 94 106 L88 128 Q58 122 36 112 Z" fill="#D97706"/>' +
      '<path d="M164 112 Q138 84 106 106 L112 128 Q142 122 164 112 Z" fill="#D97706"/>' +
      // Body & white proud falcon head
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
      // Cute scholar owl body
      '<ellipse cx="100" cy="116" rx="46" ry="50" fill="#7C3AED"/>' +
      '<ellipse cx="100" cy="128" rx="30" ry="30" fill="#EDE9FE"/>' +
      '<path d="M62 72 L76 54 L88 70 Z" fill="#6D28D9"/><path d="M138 72 L124 54 L112 70 Z" fill="#6D28D9"/>' +
      // Graduation cap
      '<polygon points="62,56 100,40 138,56 100,68" fill="#1E1B4B" stroke="#F5C451" stroke-width="2.5"/>' +
      '<line x1="132" y1="56" x2="136" y2="74" stroke="#F5C451" stroke-width="3"/><circle cx="136" cy="76" r="4" fill="#F5C451"/>' +
      // Big expressive eyes with golden scholar glasses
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
      // Pointed clever fox ears
      '<polygon points="56,96 64,44 96,76" fill="#EA580C"/><polygon points="64,84 68,56 86,74" fill="#FFEDD5"/>' +
      '<polygon points="144,96 136,44 104,76" fill="#EA580C"/><polygon points="136,84 132,56 114,74" fill="#FFEDD5"/>' +
      // Head & white cheek mask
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
      // Cute bamboo sprout leaf next to panda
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
      // Graceful curved antlers/horns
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
      // Cute cheerful steady turtle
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
  // trophy default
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

function buildFrameSvg(frame: AwardFrameKind, p: CardPalette100, W: number, H: number): string {
  const u = uid();
  if (frame === 'andalus_arch') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
      '<defs><radialGradient id="af_' + u + '" cx="50%" cy="12%" r="65%"><stop offset="0%" stop-color="' + p.accent + '" stop-opacity="0.22"/><stop offset="100%" stop-color="' + p.accent + '" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#af_' + u + ')"/>' +
      '<path d="M 26 120 Q ' + (W / 2) + ' 8 ' + (W - 26) + ' 120 L ' + (W - 26) + ' ' + (H - 26) + ' L 26 ' + (H - 26) + ' Z" fill="none" stroke="' + p.accent + '" stroke-opacity="0.52" stroke-width="4"/>' +
      '<rect x="40" y="40" width="' + (W - 80) + '" height="' + (H - 80) + '" rx="28" fill="none" stroke="' + p.accent2 + '" stroke-opacity="0.22" stroke-width="2"/>' +
      '</svg>'
    );
  }
  if (frame === 'sunburst_rays') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
      '<defs><radialGradient id="sb_' + u + '" cx="50%" cy="34%" r="60%"><stop offset="0%" stop-color="' + p.accent + '" stop-opacity="0.30"/><stop offset="100%" stop-color="' + p.accent + '" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#sb_' + u + ')"/>' +
      '<circle cx="' + (W / 2) + '" cy="' + (H * 0.34) + '" r="380" fill="none" stroke="' + p.accent + '" stroke-opacity="0.16" stroke-width="32" stroke-dasharray="16 28"/>' +
      '<rect x="20" y="20" width="' + (W - 40) + '" height="' + (H - 40) + '" rx="38" fill="none" stroke="' + p.accent + '" stroke-opacity="0.45" stroke-width="4"/>' +
      '</svg>'
    );
  }
  if (frame === 'stars_confetti') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
      '<circle cx="95" cy="95" r="135" fill="' + p.accent + '" opacity="0.15"/>' +
      '<circle cx="' + (W - 95) + '" cy="' + (H - 95) + '" r="165" fill="' + p.accent2 + '" opacity="0.15"/>' +
      '<circle cx="' + (W - 130) + '" cy="160" r="36" fill="' + p.accent + '" opacity="0.22"/>' +
      '<circle cx="135" cy="' + (H - 180) + '" r="30" fill="' + p.accent2 + '" opacity="0.22"/>' +
      '<rect x="22" y="22" width="' + (W - 44) + '" height="' + (H - 44) + '" rx="42" fill="none" stroke="' + p.accent + '" stroke-opacity="0.42" stroke-width="4" stroke-dasharray="18 10"/>' +
      '</svg>'
    );
  }
  if (frame === 'cosmic_orbits') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
      '<ellipse cx="' + (W / 2) + '" cy="' + (H / 2) + '" rx="' + (W * 0.45) + '" ry="' + (H * 0.34) + '" fill="none" stroke="' + p.accent + '" stroke-opacity="0.24" stroke-width="3" transform="rotate(-14 ' + (W / 2) + ' ' + (H / 2) + ')"/>' +
      '<ellipse cx="' + (W / 2) + '" cy="' + (H / 2) + '" rx="' + (W * 0.40) + '" ry="' + (H * 0.28) + '" fill="none" stroke="' + p.accent2 + '" stroke-opacity="0.22" stroke-width="2" transform="rotate(16 ' + (W / 2) + ' ' + (H / 2) + ')"/>' +
      '<circle cx="140" cy="180" r="9" fill="' + p.accent + '" opacity="0.65"/>' +
      '<circle cx="' + (W - 140) + '" cy="230" r="7" fill="' + p.accent2 + '" opacity="0.65"/>' +
      '<circle cx="180" cy="' + (H - 210) + '" r="8" fill="' + p.accent + '" opacity="0.55"/>' +
      '</svg>'
    );
  }
  if (frame === 'geometric_grid') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
      '<defs><pattern id="gg_' + u + '" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M 44 0 L 0 0 0 44" fill="none" stroke="' + p.accent + '" stroke-opacity="0.08" stroke-width="1.2"/></pattern></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#gg_' + u + ')"/>' +
      '<rect x="0" y="0" width="' + W + '" height="18" fill="' + p.accent + '"/>' +
      '<rect x="0" y="' + (H - 12) + '" width="' + W + '" height="12" fill="' + p.accent2 + '"/>' +
      '</svg>'
    );
  }
  if (frame === 'botanical_laurel') {
    return (
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
      '<rect x="22" y="22" width="' + (W - 44) + '" height="' + (H - 44) + '" rx="44" fill="none" stroke="' + p.accent + '" stroke-opacity="0.46" stroke-width="4"/>' +
      '<circle cx="64" cy="64" r="95" fill="' + p.accent2 + '" opacity="0.12"/>' +
      '<circle cx="' + (W - 64) + '" cy="' + (H - 64) + '" r="115" fill="' + p.accent + '" opacity="0.12"/>' +
      '</svg>'
    );
  }
  return (
    '<svg viewBox="0 0 ' + W + ' ' + H + '" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
    '<rect x="20" y="20" width="' + (W - 40) + '" height="' + (H - 40) + '" rx="36" fill="none" stroke="' + p.accent + '" stroke-opacity="0.50" stroke-width="4"/>' +
    '<rect x="34" y="34" width="' + (W - 68) + '" height="' + (H - 68) + '" rx="26" fill="none" stroke="' + p.accent2 + '" stroke-opacity="0.28" stroke-width="2"/>' +
    '</svg>'
  );
}

/**
 * Renders ANY of the 100 Honor Card Designs × 100 Color Palettes × 16 Cartoon Mascots (or AI Image!)
 * with GIANT Student Name, GIANT Exam Mark + Percentage, 5-Tier Visual Meter & Stars, and ZERO dead space!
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
  const resolvedMascot: Exclude<AwardMascotId, 'auto'> =
    params.mascotId === 'auto'
      ? (design.family === 'animals' ? design.defaultMascot : tier.autoMascot)
      : params.mascotId;

  const ce = params.editable ? ' contenteditable="true" spellcheck="false"' : '';
  const schoolName = appState.settings.schoolName || 'مدرسة التوحيد';
  const sigName = appState.settings.signature || 'جمال خالد قطريب';
  const titleStr = params.customTitle.trim() || design.name;
  const subStr = params.customSub.trim() || tier.subHint;
  const praiseStr = params.customNote.trim() || tier.defaultPraise;

  const logoHtml = appState.settings.schoolLogoDataUrl
    ? '<img src="' + appState.settings.schoolLogoDataUrl + '" style="width:74px;height:74px;border-radius:20px;object-fit:cover;border:2px solid ' + pal.accent + ';box-shadow:0 6px 16px rgba(0,0,0,0.18);" alt=""/>'
    : '<div style="width:74px;height:74px;border-radius:20px;background:' + pal.accentSoft + ';border:2px solid ' + pal.accent + ';display:flex;align-items:center;justify-content:center;font-size:34px;">' + design.icon + '</div>';

  // Mascot visual: either custom AI Pixar/Disney 3D generated illustration OR crisp 8K cartoon SVG mascot!
  const mascotSize = isLand ? 230 : (params.ratio === '1:1' ? 176 : 210);
  const mascotHtml = params.aiMascotDataUrl
    ? '<div style="width:' + mascotSize + 'px;height:' + mascotSize + 'px;border-radius:50%;overflow:hidden;border:6px solid ' + pal.accent + ';box-shadow:0 16px 34px rgba(0,0,0,0.28);margin:0 auto;flex-shrink:0;background:' + pal.cardBg + ';"><img crossorigin="anonymous" src="' + params.aiMascotDataUrl + '" style="width:100%;height:100%;object-fit:cover;display:block;" alt=""/></div>'
    : buildCartoonMascotSvg(resolvedMascot, mascotSize);

  // 5-Star visual row calibrated to real score tier
  const starsHtml = [1, 2, 3, 4, 5].map((n) => {
    const active = n <= Math.floor(tier.starsFilled);
    const half = !active && n - 0.5 <= tier.starsFilled;
    const col = active || half ? '#F59E0B' : 'rgba(148,163,184,0.35)';
    return '<span style="font-size:36px;color:' + col + ';text-shadow:' + (active ? '0 3px 10px rgba(245,158,11,0.45)' : 'none') + ';">' + (active ? '★' : (half ? '★' : '☆')) + '</span>';
  }).join('');

  // GIANT UNMISTAKABLE SCORE & VISUAL TIER BLOCK (Goal-Gradient Progress Bar + Huge Mark!)
  const scoreHeroHtml = params.hideScore
    ? '<div style="margin:10px auto;padding:18px 34px;border-radius:28px;background:' + pal.accentSoft + ';border:2.5px solid ' + pal.accent + ';display:inline-flex;flex-direction:column;align-items:center;gap:6px;">' +
      '<div style="display:flex;gap:6px;">' + starsHtml + '</div>' +
      '<div style="font-size:34px;font-weight:900;color:' + pal.cardTitle + ';">' + esc(tier.badgeText) + '</div>' +
      '</div>'
    : '<div style="margin:12px auto 14px;padding:18px 26px;border-radius:30px;background:linear-gradient(135deg,' + pal.bg2 + ' 0%,' + pal.bg + ' 100%);border:3px solid ' + tier.meterColor + ';box-shadow:0 14px 32px ' + tier.meterGlow + ';width:100%;max-width:780px;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:10px;">' +
          '<div style="display:flex;align-items:baseline;gap:14px;">' +
            '<span style="font-size:74px;font-weight:900;line-height:1;color:' + tier.meterColor + ';font-family:Cairo,sans-serif;"><bdi dir="ltr">' + pct + '%</bdi></span>' +
            '<span style="padding:7px 20px;border-radius:999px;background:' + tier.meterColor + ';color:#FFFFFF;font-size:28px;font-weight:900;">العلامة: <bdi dir="ltr">' + esc(markFrac) + '</bdi></span>' +
          '</div>' +
          '<div style="text-align:left;">' +
            '<div style="display:flex;gap:4px;justify-content:flex-end;">' + starsHtml + '</div>' +
            '<div style="font-size:22px;font-weight:900;color:' + pal.titleInk + ';margin-top:2px;">' + esc(gradeTxt) + '</div>' +
          '</div>' +
        '</div>' +
        // Goal-Gradient Visual Meter Bar (clearly signals high vs mid vs low score!)
        '<div style="width:100%;height:18px;border-radius:999px;background:rgba(148,163,184,0.26);overflow:hidden;border:1.5px solid rgba(148,163,184,0.35);">' +
          '<div style="width:' + Math.max(8, pct) + '%;height:100%;border-radius:999px;background:linear-gradient(90deg,' + tier.meterColor + ' 0%,' + pal.accent + ' 100%);"></div>' +
        '</div>' +
      '</div>';

  const cardRad = design.layout === 'floating_cloud' ? '56px' : (design.layout === 'diploma_frame' ? '26px' : '40px');
  const splitMode = isLand || design.layout === 'split_badge';

  const centerBody = splitMode
    ? '<div style="position:relative;z-index:3;flex:1;display:flex;align-items:center;gap:30px;padding:28px 36px;border-radius:' + cardRad + ';background:' + pal.cardBg + ';border:3px solid ' + pal.accent + ';box-shadow:0 22px 52px rgba(0,0,0,0.18);">' +
        '<div style="display:flex;flex-direction:column;align-items:center;gap:12px;flex-shrink:0;width:270px;">' +
          mascotHtml +
          '<div style="padding:8px 18px;border-radius:999px;background:' + tier.meterColor + ';color:#FFFFFF;font-size:21px;font-weight:900;text-align:center;">' + esc(tier.badgeText) + '</div>' +
        '</div>' +
        '<div style="flex:1;min-width:0;text-align:right;">' +
          '<div style="font-size:22px;font-weight:800;color:' + pal.accentInk + ';margin-bottom:4px;">' + esc(subStr) + '</div>' +
          '<h2 class="ab-editable"' + ce + ' style="margin:0 0 8px;font-size:66px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + pal.cardTitle + ';line-height:1.14;">' + esc(r.studentName) + '</h2>' +
          '<div class="ab-editable"' + ce + ' style="display:inline-flex;padding:6px 20px;border-radius:999px;background:' + pal.accentSoft + ';color:' + pal.cardTitle + ';font-size:24px;font-weight:800;margin-bottom:6px;">📘 ' + esc(r.examTitle) + '</div>' +
          scoreHeroHtml +
          '<p class="ab-editable"' + ce + ' style="margin:0;font-size:23px;font-weight:700;color:' + pal.cardText + ';line-height:1.55;">' + esc(praiseStr) + '</p>' +
        '</div>' +
      '</div>'
    : '<div style="position:relative;z-index:3;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:26px 34px;border-radius:' + cardRad + ';background:' + pal.cardBg + ';border:3px solid ' + pal.accent + ';box-shadow:0 22px 52px rgba(0,0,0,0.18);gap:8px;">' +
        '<div style="display:flex;align-items:center;justify-content:center;gap:22px;width:100%;">' +
          mascotHtml +
          '<div style="text-align:right;flex:1;min-width:0;">' +
            '<div style="display:inline-flex;padding:6px 18px;border-radius:999px;background:' + tier.meterColor + ';color:#FFFFFF;font-size:21px;font-weight:900;margin-bottom:8px;">' + esc(tier.badgeText) + '</div>' +
            '<div style="font-size:21px;font-weight:800;color:' + pal.accentInk + ';margin-bottom:4px;">' + esc(subStr) + '</div>' +
            '<h2 class="ab-editable"' + ce + ' style="margin:0 0 6px;font-size:64px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + pal.cardTitle + ';line-height:1.12;">' + esc(r.studentName) + '</h2>' +
            '<div class="ab-editable"' + ce + ' style="font-size:24px;font-weight:800;color:' + pal.accent + ';">📘 ' + esc(r.examTitle) + '</div>' +
          '</div>' +
        '</div>' +
        scoreHeroHtml +
        '<p class="ab-editable"' + ce + ' style="margin:0 auto;max-width:820px;font-size:23px;font-weight:700;color:' + pal.cardText + ';line-height:1.55;">' + esc(praiseStr) + '</p>' +
      '</div>';

  const html =
    '<div id="aw-artboard-root" style="position:relative;width:' + W + 'px;height:' + H + 'px;direction:rtl;font-family:Cairo,sans-serif;background:linear-gradient(155deg,' + pal.bg + ' 0%,' + pal.bg2 + ' 100%);color:' + pal.ink + ';padding:38px 46px 34px;display:flex;flex-direction:column;justify-content:space-between;gap:18px;overflow:hidden;">' +
    buildFrameSvg(design.frame, pal, W, H) +
    // Top Masthead
    '<div style="position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:16px;">' +
      logoHtml +
      '<div style="flex:1;text-align:center;">' +
        '<div style="font-size:34px;font-weight:900;font-family:Amiri,Cairo,serif;color:' + pal.titleInk + ';">' + esc(schoolName) + '</div>' +
        '<div style="display:inline-flex;align-items:center;gap:8px;padding:7px 26px;border-radius:999px;background:linear-gradient(90deg,' + pal.accent + ',' + pal.accent2 + ');color:' + pal.numInk + ';font-size:24px;font-weight:900;margin-top:4px;box-shadow:0 8px 20px rgba(0,0,0,0.18);">' +
          '<span>' + design.icon + '</span><span class="ab-editable"' + ce + '>' + esc(titleStr) + '</span>' +
        '</div>' +
      '</div>' +
      '<div style="width:80px;flex-shrink:0;">' + params.qrSvg + '</div>' +
    '</div>' +
    centerBody +
    // Bottom Signature Bar
    '<div style="position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:14px;padding-top:10px;border-top:2px solid ' + pal.rule + ';">' +
      '<span style="font-size:20px;font-weight:800;color:' + pal.muted + ';">' + esc(params.dateStr) + '</span>' +
      '<span style="font-family:Aref Ruqaa,Amiri,serif;font-size:31px;font-weight:700;color:' + pal.titleInk + ';">' + esc(sigName) + '</span>' +
    '</div>' +
    '</div>';

  return { html, W, H };
}

/**
 * Smart Instant AI-Style Design Matcher (0 latency, works offline too!)
 */
export function smartMatchAwardCombo(pctRaw: number, examTitle: string, levelId?: LevelId): {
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
      summary: 'تكريم إسلامي مذهّب (' + pick.name + ')'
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
    summary: 'تكريم فاخر متوافق مع العلامة (' + pick.name + ')'
  };
}

/**
 * Real AI Praise Writer (Gemini API) calibrated to Growth Mindset principles!
 */
export async function generateAwardPraiseWithAI(params: {
  studentName: string;
  examTitle: string;
  score: number;
  totalPoints: number;
  percentage: number;
  onProgress?: (m: string) => void;
}): Promise<string> {
  const tier = resolveScoreTierVisual(params.percentage);
  const prompt =
    'أنت معلم عربي تربوي خبير في منهجية عقلية النمو (Growth Mindset). اكتب عبارة تكريم وتشجيع عربية فصيحة موجزة (جملتان فقط، <= 26 كلمة، صفر مبالغات مزيفة):\n' +
    '- اسم الطالب: ' + params.studentName + '\n' +
    '- الاختبار: ' + params.examTitle + '\n' +
    '- العلامة الحقيقية: ' + params.score + ' من ' + params.totalPoints + ' (' + params.percentage + '%)\n' +
    '- المستوى التربوي المطلوب: ' + tier.badgeText + '\n' +
    'قواعد صارمة: إذا كانت العلامة 90%+ فاحتفِ بالإتقان والهمّة؛ إذا كانت 70–89% فشجّع التقدّم؛ إذا كانت أقل من 70% فامدح شجاعة المحاولة ووجّه للمراجعة بهدوء دون وصفه بالعبقرية المبالغ فيها. أرجع العبارة العربية فقط بلا علامات تنصيص.';
  const res = await callGeminiSmart([{ text: prompt }], {
    isJson: false,
    maxTokens: 180,
    temperature: 0.45,
    timeoutMs: 25000,
    onProgress: params.onProgress
  });
  return res.text.trim().replace(/^["«']+|["»']+$/g, '');
}

/**
 * Real AI 3D Cartoon Animal / Creative Mascot Scene Generator (Pixar/Disney 3D via Gemini Image!)
 */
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
