import { CARD_PALETTES_100 } from './card-palettes-100';

export type CardFormat =
  | 'summary' | 'concept' | 'compare' | 'steps' | 'quote'
  | 'mindmap' | 'qa' | 'formula' | 'story' | 'editorial';

export type CardThemeId = string;
export type CardStyleId = string;
export type CardRatio = '1:1' | '4:5' | '9:16' | '16:9';
export type CardSignMode = 'school' | 'fb_gold' | 'cam_gold' | 'none';
export type CardHeroStyle = 'top_banner' | 'subtle_bg';

export interface EduCardItem {
  title: string;
  text: string;
  tag?: string;
}

export interface EduCardSlide {
  badge: string;
  heading: string;
  subtitle: string;
  items: EduCardItem[];
  takeaway: string;
  leftTitle?: string;
  rightTitle?: string;
  heroImage?: string;
  sourceRef?: string;
}

export interface EduCardDeck {
  id: string;
  title: string;
  subject: string;
  format: CardFormat;
  styleId?: CardStyleId;
  theme: CardThemeId;
  ratio: CardRatio;
  font: string;
  fontScale: number;
  signMode: CardSignMode;
  heroStyle: CardHeroStyle;
  slides: EduCardSlide[];
  contentKind?: EduContentKind;
  difficulty?: EduDifficulty;
  hybridMode?: HybridCreationMode;
  brandId?: string;
  overrides?: CardDesignOverrides;
  savedAt?: string;
}

export interface CardThemeMeta {
  id: string;
  name: string;
  swatch: string;
  dark: boolean;
}

export const CLASSIC_THEME_IDS = [
  'swiss_ivory', 'obsidian_gold', 'emerald_andalus', 'cobalt_apple',
  'crimson_gold', 'kids_sunshine', 'slate_chalk', 'royal_night'
] as const;

export const CARD_THEMES: CardThemeMeta[] = CARD_PALETTES_100.map((p) => ({
  id: p.id, name: p.name, swatch: p.swatch, dark: p.dark
}));

export const CARD_FORMATS: Array<{ id: CardFormat; name: string; icon: string }> = [
  { id: 'summary',   name: 'ملخص Bento',   icon: '🧩' },
  { id: 'concept',   name: 'قاعدة ومفهوم', icon: '💡' },
  { id: 'compare',   name: 'مقارنة VS',    icon: '⚖️' },
  { id: 'steps',     name: 'خطوات ومسار',  icon: '🪜' },
  { id: 'quote',     name: 'حكمة أو آية',  icon: '✨' },
  { id: 'mindmap',   name: 'خريطة ذهنية',  icon: '🧠' },
  { id: 'qa',        name: 'سؤال وجواب',   icon: '❓' },
  { id: 'formula',   name: 'قانون ومثال',  icon: '📐' },
  { id: 'story',     name: 'براعم وقصص',   icon: '🌟' },
  { id: 'editorial', name: 'إنفوغرافيك',   icon: '📰' }
];

export const CARD_AI_STYLES: Array<{ id: string; name: string; prompt: string }> = [
  { id: 'glass_3d',   name: 'زجاج أبل 3D عصري',      prompt: 'Ultra-clean Apple Keynote minimalist 3D glass and anodized matte studio illustration, luminous soft rim lighting, crisp architectural clarity' },
  { id: 'papercut',   name: 'ديوراما ورقية مضيئة',    prompt: 'Artisanal multi-layered 3D paper-cut lightbox diorama, warm golden backlit depth, crisp soft shadows, vibrant warm educational palette' },
  { id: 'gold_sculpt',name: 'نحت ذهبي فاخر',          prompt: 'Museum-grade sculpted brushed 24k gold and ivory minimalist geometric emblem under soft warm studio spotlight, high-contrast elegance' },
  { id: 'watercolor', name: 'ألوان مائية مشرقة',      prompt: 'Luminous fine-art educational watercolor illustration on crisp textured cotton paper, radiant gold, turquoise and coral strokes, airy clean composition' },
  { id: 'kids_3d',    name: 'حكاية براعم دافئة 3D',   prompt: 'Cheerful Pixar-inspired bright 3D educational miniature scene, sunlit joyful warm colors, friendly clean storybook charm, soft bokeh' },
  { id: 'editorial',  name: 'معماري تحريري نقي',      prompt: 'High-fashion Pentagram Swiss editorial studio photography, sunlit alabaster architectural shadows, refined minimalist symbolic object' }
];

export function cardDimsForRatio(ratio: CardRatio): { W: number; H: number } {
  if (ratio === '1:1') return { W: 1080, H: 1080 };
  if (ratio === '9:16') return { W: 1080, H: 1920 };
  if (ratio === '16:9') return { W: 1600, H: 900 };
  return { W: 1080, H: 1350 };
}

export type EduContentKind = 'flashcards' | 'summary' | 'infographic' | 'poster';
export type EduDifficulty = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export interface ContentKindGovernanceRule {
  id: EduContentKind;
  name: string;
  icon: string;
  desc: string;
  allowedFormats: CardFormat[];
  defaultFormat: CardFormat;
  defaultStyleId: string;
  defaultPaletteId: string;
  defaultRatio: CardRatio;
  maxItemsPerSlide: number;
  maxHeadingWords: number;
}

export const CONTENT_KIND_GOVERNANCE: Record<EduContentKind, ContentKindGovernanceRule> = {
  flashcards: {
    id: 'flashcards',
    name: 'بطاقات استرجاع نشط (Flashcards)',
    icon: '❓',
    desc: 'سؤال واحد محدد + إجابة مباشرة + مرجع المصدر للمراجعة والتكرار المتباعد',
    allowedFormats: ['qa', 'concept', 'formula', 'story'],
    defaultFormat: 'qa',
    defaultStyleId: 'st_062',
    defaultPaletteId: 'p061',
    defaultRatio: '1:1',
    maxItemsPerSlide: 4,
    maxHeadingWords: 7
  },
  summary: {
    id: 'summary',
    name: 'ملخص دراسي منظم (Study Summary)',
    icon: '🧩',
    desc: 'نقاط مركّزة ومقسّمة معرفياً دون نسخ فقرات طويلة',
    allowedFormats: ['summary', 'concept', 'steps', 'formula'],
    defaultFormat: 'summary',
    defaultStyleId: 'st_005',
    defaultPaletteId: 'emerald_andalus',
    defaultRatio: '4:5',
    maxItemsPerSlide: 6,
    maxHeadingWords: 7
  },
  infographic: {
    id: 'infographic',
    name: 'إنفوجرافيك بصري (Infographic)',
    icon: '📊',
    desc: 'مقارنات، خطوات متسلسلة، خرائط ذهنية، ومخططات بصرية متوازنة',
    allowedFormats: ['editorial', 'compare', 'steps', 'mindmap', 'formula'],
    defaultFormat: 'editorial',
    defaultStyleId: 'st_091',
    defaultPaletteId: 'cobalt_apple',
    defaultRatio: '4:5',
    maxItemsPerSlide: 6,
    maxHeadingWords: 7
  },
  poster: {
    id: 'poster',
    name: 'ملصق تعليمي / حكمة (Poster)',
    icon: '✨',
    desc: 'فكرة محورية بارزة بحجم خط عالٍ للسبورة أو المشاركة السريعة',
    allowedFormats: ['quote', 'story', 'concept', 'editorial'],
    defaultFormat: 'quote',
    defaultStyleId: 'st_042',
    defaultPaletteId: 'obsidian_gold',
    defaultRatio: '4:5',
    maxItemsPerSlide: 4,
    maxHeadingWords: 8
  }
};

export interface CardQualityCheckItem {
  label: string;
  passed: boolean;
  detail: string;
}

export interface CardQualityReport {
  score: number;
  gradeAr: string;
  checks: CardQualityCheckItem[];
  warnings: string[];
  duplicateCount: number;
  avgGroundingPct: number;
}

export type HybridCreationMode = 'ready_made' | 'ai_design' | 'template_ai' | 'manual_ai';
export type CardSectionLayerId = 'header' | 'hero' | 'items' | 'takeaway';
export type CardLayerId = CardSectionLayerId | 'footer';
export type CardShadowDepth = 'none' | 'soft' | 'rich' | '3d';

export type AiDesignActionId =
  | 'design_for_me'
  | 'make_professional'
  | 'improve_hierarchy'
  | 'simplify_layout'
  | 'make_elegant'
  | 'make_colorful'
  | 'improve_typography'
  | 'fix_overflow'
  | 'suggest_colors'
  | 'generate_variations';

export interface CardDesignOverrides {
  textAlign?: 'right' | 'center' | 'left';
  lineHeight?: number;
  spacingScale?: number;
  radiusPx?: number;
  borderWidth?: number;
  shadowDepth?: CardShadowDepth;
  safeMarginPx?: number;
  bgOpacity?: number;
  showGuides?: boolean;
  hiddenLayers?: CardLayerId[];
  lockedLayers?: CardLayerId[];
  sectionOrder?: CardSectionLayerId[];
  brandHeader?: string;
  brandFooter?: string;
}

export interface BrandIdentityProfile {
  id: string;
  name: string;
  paletteId: string;
  font: string;
  styleId: string;
  signMode: CardSignMode;
  radiusPx: number;
  headerLabel: string;
  footerLabel: string;
  createdAtIso: string;
}

export interface DesignVariationOption {
  id: string;
  title: string;
  direction: string;
  rationale: string;
  format: CardFormat;
  styleId: string;
  paletteId: string;
  font: string;
  ratio: CardRatio;
  overrides: Partial<CardDesignOverrides>;
}

export interface DeckVersionSnapshot {
  id: string;
  label: string;
  savedAtIso: string;
  deck: EduCardDeck;
}

export interface CreativeDirectionBrief {
  contentKind: EduContentKind;
  densityLevel: 'light' | 'balanced' | 'dense';
  wordCount: number;
  recommendedFormat: CardFormat;
  recommendedStyleId: string;
  recommendedPaletteId: string;
  recommendedFont: string;
  visualMoodAr: string;
  suggestions: string[];
}

// ==================== PHASE 3: UNIFIED PROFESSIONAL TEMPLATE ENGINE & SM-2 ACTIVE RECALL (v90.0) ====================
export interface UnifiedTemplateManifest {
  templateId: string;
  version: string;
  studio: 'flashcards' | 'awards';
  name: string;
  direction: string;
  category: string;
  supportedContentTypes: string[];
  paletteId: string;
  font: string;
  aspectRatios: string[];
  rtlCompliant: boolean;
}

export interface TemplateQualityGateResult {
  passed: boolean;
  score: number;
  issues: string[];
}

export function validateTemplateManifestQuality(m: UnifiedTemplateManifest): TemplateQualityGateResult {
  const issues: string[] = [];
  if (!m.templateId.trim()) issues.push('Missing templateId');
  if (!m.name.trim()) issues.push('Missing template name');
  if (!m.supportedContentTypes.length) issues.push('No supportedContentTypes');
  if (!m.rtlCompliant) issues.push('Template is not RTL-certified');
  if (!m.aspectRatios.length) issues.push('No aspect ratios defined');
  const palExists = CARD_PALETTES_100.some((p) => p.id === m.paletteId);
  if (!palExists) issues.push('Invalid paletteId: ' + m.paletteId);
  const score = Math.max(0, 100 - issues.length * 25);
  return { passed: issues.length === 0, score, issues };
}

export interface StudyDirectionSpec {
  id: string;
  name: string;
  directionEn: string;
  icon: string;
  contentKind: EduContentKind;
  format: CardFormat;
  styleId: string;
  paletteId: string;
  font: string;
  ratio: CardRatio;
  desc: string;
}

export const STUDY_DIRECTIONS_15: StudyDirectionSpec[] = [
  { id: 'sd_01', name: 'الأكاديمي المينيمال',       directionEn: 'Academic Minimal',         icon: '📄', contentKind: 'summary',     format: 'summary',   styleId: 'st_001', paletteId: 'swiss_ivory',     font: 'IBM Plex Sans Arabic', ratio: '4:5', desc: 'وضوح سويسري هادئ للمذاكرة العميقة' },
  { id: 'sd_02', name: 'بطاقات الدراسة الفاخرة',    directionEn: 'Premium Study Cards',      icon: '🎓', contentKind: 'summary',     format: 'summary',   styleId: 'st_005', paletteId: 'emerald_andalus', font: 'Cairo',                ratio: '4:5', desc: 'تدرّج بصري راقٍ للملخصات المتكاملة' },
  { id: 'sd_03', name: 'العلمي الحديث',             directionEn: 'Modern Scientific',        icon: '🔬', contentKind: 'infographic', format: 'editorial', styleId: 'st_091', paletteId: 'cobalt_apple',    font: 'IBM Plex Sans Arabic', ratio: '4:5', desc: 'شبكة منظّمة للحقائق والعلوم التجريبية' },
  { id: 'sd_04', name: 'التعلم المرمّز بالألوان',   directionEn: 'Color-Coded Learning',     icon: '🎨', contentKind: 'summary',     format: 'steps',     styleId: 'st_032', paletteId: 'p024',            font: 'Cairo',                ratio: '4:5', desc: 'تمييز بصري للمراحل والأفكار المتسلسلة' },
  { id: 'sd_05', name: 'بطاقات الذاكرة البصرية',    directionEn: 'Visual Memory Cards',      icon: '🧠', contentKind: 'infographic', format: 'mindmap',   styleId: 'st_052', paletteId: 'p031',            font: 'Cairo',                ratio: '1:1', desc: 'خرائط ذهنية لربط الفروع بالمفهوم المركزي' },
  { id: 'sd_06', name: 'التعلم المصوّر (Dual Code)',directionEn: 'Illustrated Learning',     icon: '🖼️', contentKind: 'poster',      format: 'editorial', styleId: 'st_092', paletteId: 'royal_sand_c',    font: 'Cairo',                ratio: '4:5', desc: 'دمج الصورة التوضيحية مع نص موجز' },
  { id: 'sd_07', name: 'بطاقات المفردات اللغوية',   directionEn: 'Vocabulary Cards',         icon: '🔤', contentKind: 'flashcards',  format: 'concept',   styleId: 'st_012', paletteId: 'p012',            font: 'Amiri',                ratio: '1:1', desc: 'المفردة، المعنى، والسياق اللغوي الدقيق' },
  { id: 'sd_08', name: 'بطاقات سؤال وجواب',         directionEn: 'Question & Answer Cards',  icon: '❓', contentKind: 'flashcards',  format: 'qa',        styleId: 'st_062', paletteId: 'p061',            font: 'Cairo',                ratio: '1:1', desc: 'استرجاع نشط مباشر بسؤال واضح وإجابة دقيقة' },
  { id: 'sd_09', name: 'التعريف والمفهوم',          directionEn: 'Definition & Concept',     icon: '💡', contentKind: 'flashcards',  format: 'concept',   styleId: 'st_011', paletteId: 'p014',            font: 'Cairo',                ratio: '4:5', desc: 'تحديد المفهوم مع مثال تطبيقي ملموس' },
  { id: 'sd_10', name: 'بطاقات القوانين والمعادلات',directionEn: 'Formula Cards',            icon: '📐', contentKind: 'flashcards',  format: 'formula',   styleId: 'st_072', paletteId: 'p032',            font: 'IBM Plex Sans Arabic', ratio: '4:5', desc: 'القانون الرياضي + شرح الرموز + مثال محلول' },
  { id: 'sd_11', name: 'بطاقات المقارنة VS',        directionEn: 'Comparison Cards',         icon: '⚖️', contentKind: 'infographic', format: 'compare',   styleId: 'st_022', paletteId: 'cobalt_apple',    font: 'Cairo',                ratio: '4:5', desc: 'عمودان متقابلان لإبراز الفروق الجوهرية' },
  { id: 'sd_12', name: 'تعلّم اللغات والإعراب',     directionEn: 'Language Learning Cards',  icon: '✒️', contentKind: 'flashcards',  format: 'concept',   styleId: 'st_015', paletteId: 'p018',            font: 'Amiri',                ratio: '4:5', desc: 'قواعد النحو واللغات بوضوح تشكيلي كامل' },
  { id: 'sd_13', name: 'الطبي والعلمي الدقيق',      directionEn: 'Medical & Scientific',     icon: '🩺', contentKind: 'infographic', format: 'steps',     styleId: 'st_035', paletteId: 'imperial_teal',   font: 'IBM Plex Sans Arabic', ratio: '4:5', desc: 'تسلسل منهجي عالي التباين للعلوم الدقيقة' },
  { id: 'sd_14', name: 'تعليم البراعم المشوّق',     directionEn: 'Children Learning Cards',  icon: '🌟', contentKind: 'flashcards',  format: 'story',     styleId: 'st_081', paletteId: 'kids_sunshine',   font: 'Tajawal',              ratio: '1:1', desc: 'أسلوب مبسّط ومبهج للفئة العمرية 5–8 سنوات' },
  { id: 'sd_15', name: 'بطاقات المراجعة الراقية',   directionEn: 'Elegant Revision Cards',   icon: '✨', contentKind: 'poster',      format: 'quote',     styleId: 'st_042', paletteId: 'obsidian_gold',   font: 'Amiri',                ratio: '4:5', desc: 'مراجعة نهائية مركّزة للقواعد والآيات والحكم' }
];

export type StudyMasteryRating = 'again' | 'hard' | 'good' | 'easy';

export interface FlashcardStudyProgress {
  cardKey: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  lastRating: StudyMasteryRating;
  nextReviewIso: string;
  updatedAtIso: string;
}

/**
 * Pure SM-2 Spaced Repetition Scheduler (100% offline, deterministic).
 */
export function computeNextSm2Progress(
  prev: FlashcardStudyProgress | undefined,
  cardKey: string,
  rating: StudyMasteryRating
): FlashcardStudyProgress {
  const q = rating === 'again' ? 1 : (rating === 'hard' ? 3 : (rating === 'good' ? 4 : 5));
  let reps = prev ? prev.repetitions : 0;
  let interval = prev ? prev.intervalDays : 0;
  let ef = prev ? prev.easeFactor : 2.5;

  if (q < 3) {
    reps = 0;
    interval = 1;
  } else {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 4;
    else interval = Math.max(1, Math.round(interval * ef));
    if (rating === 'hard') interval = Math.max(1, Math.round(interval * 0.8));
    if (rating === 'easy') interval = Math.max(2, Math.round(interval * 1.3));
    reps += 1;
  }

  ef = Math.max(1.3, Number((ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2)));
  const nextMs = Date.now() + interval * 86400000;
  return {
    cardKey,
    repetitions: reps,
    intervalDays: interval,
    easeFactor: ef,
    lastRating: rating,
    nextReviewIso: new Date(nextMs).toISOString(),
    updatedAtIso: new Date().toISOString()
  };
}

// ==================== v91.0 ZERO-CLUTTER STUDIO A: 20 INTEGRATED EDUCATIONAL CARD TEMPLATES ====================
export type EduTpl20Cat = 'all' | 'summary' | 'qa' | 'compare_steps' | 'mindmap_formula' | 'kids_quote';

export interface EduTemplate20 {
  id: string;
  name: string;
  subtitle: string;
  cat: Exclude<EduTpl20Cat, 'all'>;
  icon: string;
  contentKind: EduContentKind;
  format: CardFormat;
  styleId: string;
  paletteId: string;
  font: string;
  ratio: CardRatio;
}

export const EDU_TPL20_CATS: Array<{ id: EduTpl20Cat; name: string }> = [
  { id: 'all',             name: 'الكل (20)' },
  { id: 'summary',         name: 'ملخصات' },
  { id: 'qa',              name: 'سؤال وجواب' },
  { id: 'compare_steps',   name: 'مقارنة وخطوات' },
  { id: 'mindmap_formula', name: 'خرائط وقوانين' },
  { id: 'kids_quote',      name: 'براعم وحكم' }
];

export const EDU_TEMPLATES_20: EduTemplate20[] = [
  // 1-4: Summaries & Academic Concepts
  { id: 'et_01', name: 'السويسري النقي',        subtitle: 'ملخص أكاديمي أبيض وأزرق',      cat: 'summary',         icon: '📄', contentKind: 'summary',     format: 'summary',   styleId: 'st_001', paletteId: 'swiss_ivory',     font: 'IBM Plex Sans Arabic', ratio: '4:5' },
  { id: 'et_02', name: 'الزمرد الأندلسي',       subtitle: 'ملخص إسلامي زمردي وذهبي',       cat: 'summary',         icon: '🕌', contentKind: 'summary',     format: 'summary',   styleId: 'st_005', paletteId: 'emerald_andalus', font: 'Amiri',                ratio: '4:5' },
  { id: 'et_03', name: 'الرملي الملكي',         subtitle: 'بطاقة مفهوم دافئة مريحة',       cat: 'summary',         icon: '💡', contentKind: 'summary',     format: 'concept',   styleId: 'st_012', paletteId: 'royal_sand_c',    font: 'Cairo',                ratio: '4:5' },
  { id: 'et_04', name: 'الإنفوغرافيك العلمي',   subtitle: 'بطاقة حقائق علمية حديثة',       cat: 'summary',         icon: '🔬', contentKind: 'infographic', format: 'editorial', styleId: 'st_091', paletteId: 'cobalt_apple',    font: 'IBM Plex Sans Arabic', ratio: '4:5' },

  // 5-8: Q&A & Active Recall Flashcards
  { id: 'et_05', name: 'فلاش كارد بنفسجي',      subtitle: 'سؤال واضح وإجابة مباشرة',       cat: 'qa',              icon: '❓', contentKind: 'flashcards',  format: 'qa',        styleId: 'st_062', paletteId: 'p061',            font: 'Cairo',                ratio: '1:1' },
  { id: 'et_06', name: 'سبورة المراجعة',        subtitle: 'سؤال وجواب بأسلوب السبورة',     cat: 'qa',              icon: '🖤', contentKind: 'flashcards',  format: 'qa',        styleId: 'st_061', paletteId: 'slate_chalk',     font: 'Cairo',                ratio: '1:1' },
  { id: 'et_07', name: 'تثبيت المفردات',        subtitle: 'المصطلح والمعنى والمثال',       cat: 'qa',              icon: '🔤', contentKind: 'flashcards',  format: 'concept',   styleId: 'st_011', paletteId: 'p012',            font: 'Amiri',                ratio: '1:1' },
  { id: 'et_08', name: 'ليلة الامتحان',         subtitle: 'مراجعة سريعة بألوان دافئة',     cat: 'qa',              icon: '⚡', contentKind: 'flashcards',  format: 'qa',        styleId: 'st_064', paletteId: 'p041',            font: 'Cairo',                ratio: '4:5' },

  // 9-12: Comparisons & Sequential Steps
  { id: 'et_09', name: 'مقارنة VS الكوبالت',    subtitle: 'عمودان متقابلان للمقارنة',       cat: 'compare_steps',   icon: '⚖️', contentKind: 'infographic', format: 'compare',   styleId: 'st_022', paletteId: 'cobalt_apple',    font: 'Cairo',                ratio: '4:5' },
  { id: 'et_10', name: 'مقارنة هارفارد',        subtitle: 'مقارنة كلاسيكية قرمزي وعاجي',    cat: 'compare_steps',   icon: '🏛️', contentKind: 'infographic', format: 'compare',   styleId: 'st_021', paletteId: 'crimson_gold',    font: 'Amiri',                ratio: '4:5' },
  { id: 'et_11', name: 'خطوات متسلسلة',         subtitle: 'شرح المراحل مرقّمة بوضوح',       cat: 'compare_steps',   icon: '🪜', contentKind: 'infographic', format: 'steps',     styleId: 'st_032', paletteId: 'p024',            font: 'Cairo',                ratio: '4:5' },
  { id: 'et_12', name: 'مسار الفيروز العلمي',   subtitle: 'خطوات تجريبية وعملية نظيفة',     cat: 'compare_steps',   icon: '🧭', contentKind: 'infographic', format: 'steps',     styleId: 'st_035', paletteId: 'imperial_teal',   font: 'IBM Plex Sans Arabic', ratio: '4:5' },

  // 13-16: Mind Maps & Math/Science Formulas
  { id: 'et_13', name: 'خريطة ذهنية سماوية',    subtitle: 'مفهوم مركزي وفروع متوازنة',      cat: 'mindmap_formula', icon: '🧠', contentKind: 'infographic', format: 'mindmap',   styleId: 'st_052', paletteId: 'p031',            font: 'Cairo',                ratio: '1:1' },
  { id: 'et_14', name: 'خريطة الليل الملكي',    subtitle: 'خريطة داكنة بلمعة نيون هادئة',   cat: 'mindmap_formula', icon: '🌌', contentKind: 'infographic', format: 'mindmap',   styleId: 'st_051', paletteId: 'royal_night',     font: 'Cairo',                ratio: '1:1' },
  { id: 'et_15', name: 'قانون ومثال محلول',     subtitle: 'للرياضيات والفيزياء والمعادلات', cat: 'mindmap_formula', icon: '📐', contentKind: 'flashcards',  format: 'formula',   styleId: 'st_072', paletteId: 'p032',            font: 'IBM Plex Sans Arabic', ratio: '4:5' },
  { id: 'et_16', name: 'ملخص القواعد النحوية',  subtitle: 'قواعد اللغة العربية والإعراب',   cat: 'mindmap_formula', icon: '✒️', contentKind: 'summary',     format: 'concept',   styleId: 'st_015', paletteId: 'p018',            font: 'Amiri',                ratio: '4:5' },

  // 17-20: Kids & Quotes/Posters
  { id: 'et_17', name: 'إشراقة البراعم',        subtitle: 'ألوان مبهجة للصغار 5–8 سنوات',  cat: 'kids_quote',      icon: '🌟', contentKind: 'flashcards',  format: 'story',     styleId: 'st_081', paletteId: 'kids_sunshine',   font: 'Tajawal',              ratio: '1:1' },
  { id: 'et_18', name: 'حكاية الدرس الملوّنة',  subtitle: 'بطاقة قصصية ناعمة للبراعم',      cat: 'kids_quote',      icon: '🎈', contentKind: 'poster',      format: 'story',     styleId: 'st_082', paletteId: 'p056',            font: 'Tajawal',              ratio: '1:1' },
  { id: 'et_19', name: 'أوبسيديان والذهب',      subtitle: 'بوستر آية أو حديث أو حكمة',      cat: 'kids_quote',      icon: '✨', contentKind: 'poster',      format: 'quote',     styleId: 'st_042', paletteId: 'obsidian_gold',   font: 'Amiri',                ratio: '4:5' },
  { id: 'et_20', name: 'بوستر العرض والسبورة',  subtitle: 'مقاس عريض للعرض الصفي',         cat: 'kids_quote',      icon: '📽️', contentKind: 'poster',      format: 'editorial', styleId: 'st_092', paletteId: 'p014',            font: 'Cairo',                ratio: '16:9' }
];

// ==================== v92.0 AI FULL-ART ILLUSTRATED POSTER STUDIO (MODELED ON USER'S 10 REFERENCE POSTERS) ====================
export interface FullArtPosterStyle {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  swatchA: string;
  swatchB: string;
  accent: string;
  defaultRatio: '4:5' | '1:1' | '9:16';
  artDirectionPrompt: string;
}

export const FULL_ART_EDU_STYLES_10: FullArtPosterStyle[] = [
  {
    id: 'art_hijri_grid',
    name: 'إنفوجرافيك مصوّر ملوّن',
    subtitle: 'بطاقات مائية بأيقونات مرسومة وتشكيل',
    icon: '🕌',
    swatchA: '#FFF8EB',
    swatchB: '#D1FAE5',
    accent: '#0F766E',
    defaultRatio: '4:5',
    artDirectionPrompt:
      'Vibrant Arabic educational children infographic poster on warm cream paper, decorated at the top with a glowing Islamic lantern, golden crescent, cute mosque domes, green leaves and blossoms, a curved teal banner subtitle, and a clean 2-column grid of soft pastel color-coded rounded panels with numbered colored corner tags; each panel contains its own charming hand-painted watercolor illustration matching that point and crisp bold vocalized Arabic typography'
  },
  {
    id: 'art_pixar_plaque',
    name: 'بيكسار 3D ولوحة حجرية',
    subtitle: 'شخصية 3D مبتسمة بجانب لوحة منحوتة',
    icon: '🌟',
    swatchA: '#F5EDE1',
    swatchB: '#E2D4BC',
    accent: '#3F6212',
    defaultRatio: '4:5',
    artDirectionPrompt:
      'Ultra-detailed Pixar Disney 3D studio render in a sunlit Islamic courtyard with soft green climbing leaves and warm bokeh; on the right stands an adorable cheerful Arab boy in a clean white traditional thobe smiling warmly while holding a white daisy flower; on the left stands a sculpted warm cream limestone plaque with raised embossed 3D green and terracotta Arabic calligraphy title and rounded carved horizontal bars each paired with a glossy 3D circular icon medallion'
  },
  {
    id: 'art_dark_emerald_3d',
    name: 'علمي زمردي وذهبي 3D',
    subtitle: 'خلفية زمردية داكنة ورسم 3D مضيء',
    icon: '✨',
    swatchA: '#06211B',
    swatchB: '#0F3D33',
    accent: '#EAB308',
    defaultRatio: '4:5',
    artDirectionPrompt:
      'Luxury dark emerald green and brushed 24k gold 3D scientific educational infographic poster; luminous dramatic 3D central visual illustration with soft golden glow points, thin crisp golden leader lines pointing to neat dark-emerald gold-bordered info badges with clear icons and bold white/gold Arabic typography, golden ornate title at top, and a tidy horizontal summary icon strip at the bottom'
  },
  {
    id: 'art_kids_watercolor',
    name: 'قصص أطفال مائية دافئة',
    subtitle: 'ألوان مائية ناعمة ومشاهد كرتونية مشكّلة',
    icon: '🎨',
    swatchA: '#FDF8EE',
    swatchB: '#E0F2FE',
    accent: '#0284C7',
    defaultRatio: '4:5',
    artDirectionPrompt:
      'Warm storybook watercolor children educational poster with soft pastel sky-blue and cream parchment panels inside a delicate ornamental border, hanging golden lanterns, tiny cute birds and stars, expressive friendly cartoon children illustrating the lesson step-by-step, and very large ultra-clear black vocalized Arabic calligraphy with full tashkeel'
  },
  {
    id: 'art_mindmap_radial',
    name: 'خريطة ذهنية مصوّرة',
    subtitle: 'دائرة مركزية وفروع ملوّنة برسوم',
    icon: '🧠',
    swatchA: '#F4F7E8',
    swatchB: '#DCFCE7',
    accent: '#15803D',
    defaultRatio: '4:5',
    artDirectionPrompt:
      'Rich illustrated Arabic radial mind-map infographic poster on warm cream parchment with subtle botanical leaves and hanging Islamic lantern at top; a bold emerald green central circle with white Arabic title connected by smooth color-coded curved branches to numbered pastel rounded cards arranged harmoniously around the center, each card containing a tiny cute hand-painted illustration and crisp concise Arabic text, plus a neat bottom memory-recap strip'
  },
  {
    id: 'art_pillars_cartoon',
    name: 'بطاقات أركان كرتونية 3D',
    subtitle: 'مشاهد كرتونية محبّبة لكل ركن وخطوة',
    icon: '🎈',
    swatchA: '#FFF9F0',
    swatchB: '#FCE7F3',
    accent: '#DB2777',
    defaultRatio: '4:5',
    artDirectionPrompt:
      'Cheerful modern Islamic children poster with colorful puffy 3D Arabic title flanked by a smiling golden crescent and cute cloud; organized into vibrant color-coded vertical rounded cards (green, sky blue, amber, rose, purple), each topped with a numbered circle badge, bold colored title pill, an adorable 3D storybook cartoon scene depicting that exact point, and clean readable Arabic explanation underneath'
  },
  {
    id: 'art_minimal_arrows',
    name: 'أبيض نقي وأسهم ملونة',
    subtitle: 'قاعدة أو آية بإطار ذهبي وأسهم للرسوم',
    icon: '🎯',
    swatchA: '#FFFFFF',
    swatchB: '#ECFDF5',
    accent: '#B45309',
    defaultRatio: '1:1',
    artDirectionPrompt:
      'Ultra-clean minimalist educational poster on a pure crisp white background; at the top sits an elegant golden Islamic ornamental cartouche framing the main Arabic verse or rule with key words highlighted in distinct colors (amber, emerald, crimson); smooth color-coded curved arrows flow gracefully downward from each colored keyword directly to high-detail realistic painted illustrations in the middle, anchored by a soft mint watercolor brushstroke takeaway note at the bottom'
  },
  {
    id: 'art_heritage_ivory',
    name: 'موسوعة تراثية مائية',
    subtitle: 'ورق عاجي ورسوم يدوية متراصّة بلا صناديق',
    icon: '📜',
    swatchA: '#FAF5E8',
    swatchB: '#EFE4CE',
    accent: '#78350F',
    defaultRatio: '4:5',
    artDirectionPrompt:
      'Museum-grade classic Arabic heritage encyclopedia poster on warm ivory cotton watercolor paper with ZERO boxes or heavy borders; refined dark-brown Arabic calligraphy title at top, followed by an airy well-spaced grid of exquisite hand-drawn ink-and-watercolor illustrations with clean bold Arabic term titles and short 1-line definitions printed neatly underneath each illustration'
  },
  {
    id: 'art_ink_comic',
    name: 'حبر وكوميكس تعليمي',
    subtitle: 'رسم حبري أبيض وأسود بلمسة حمراء',
    icon: '✒️',
    swatchA: '#FFFFFF',
    swatchB: '#FEE2E2',
    accent: '#B91C1C',
    defaultRatio: '4:5',
    artDirectionPrompt:
      'Striking hand-drawn black-ink editorial sketch educational poster on pure white paper with bold crimson red accents; hand-sketched wooden signboard header at top with large impactful black and red Arabic calligraphy, followed by clean circular illustrated emblem badges arranged neatly in balanced rows with expressive ink drawings and crisp bold Arabic captions underneath, plus a classic framed reference bar at the bottom'
  },
  {
    id: 'art_parchment_flow',
    name: 'مخطط مسار على ورق عتيق',
    subtitle: 'مخطوطات وأسهم منحنية ورسوم تعبيرية',
    icon: '🧭',
    swatchA: '#F5EAD6',
    swatchB: '#E7D3B0',
    accent: '#9A3412',
    defaultRatio: '1:1',
    artDirectionPrompt:
      'Engaging hand-drawn visual-thinking flow poster on warm antique parchment paper; unrolled cream paper banners connected by sweeping dark-ink curved arrows guiding the eye from top to bottom through short impactful Arabic phrases (key words highlighted in deep crimson), paired with expressive charming hand-drawn watercolor doodles, glowing lightbulb, sprouting plant, warm golden sunrise and subtle mosque silhouette in the lower corners'
  }
];

export interface FullArtPosterRecord {
  id: string;
  title: string;
  subject: string;
  ageGroup: 'kids' | 'junior' | 'youth';
  styleId: string;
  ratio: '4:5' | '1:1' | '9:16';
  pointsText: string;
  takeaway: string;
  signMode: 'gold_fb' | 'gold_cam' | 'text_only' | 'none';
  imageDataUrl: string;
  promptUsed: string;
  provider: string;
  createdAtIso: string;
}

// ==================== v93.0 EDU CREATIVE STUDIO — ENTERPRISE DETERMINISTIC 50-TEMPLATE ENGINE ====================
export type StudioCardMode = 'award' | 'flashcard';
export type TemplateGroupId = 'royal' | 'girly' | 'boyish' | 'academic' | 'islamic' | 'modern' | 'educational';
export type TemplateLayoutArch =
  | 'royal_plaque'
  | 'marble_columns'
  | 'arch_palace'
  | 'botanical_wreath'
  | 'pastel_ribbons'
  | 'hero_shield'
  | 'cosmic_orbit'
  | 'diploma_classic'
  | 'swiss_exec'
  | 'andalus_mihrab'
  | 'bento_3d'
  | 'flash_split';

export type TemplateBgStyle =
  | 'marble_gold'
  | 'emerald_velvet'
  | 'obsidian_luxury'
  | 'royal_silk'
  | 'arabesque_palace'
  | 'parchment_calligraphy'
  | 'botanical_blush'
  | 'starry_pastel'
  | 'garden_butterflies'
  | 'pearl_roses'
  | 'sport_diagonal'
  | 'space_cosmos'
  | 'tech_circuit'
  | 'speed_track'
  | 'ivory_academic'
  | 'navy_silver'
  | 'andalus_mosaic'
  | 'lantern_crescent'
  | 'gradient_3d'
  | 'geometric_pop'
  | 'cartoon_playful'
  | 'clean_edu_grid';

export type TemplateFrameAsset =
  | 'gold_ornate'
  | 'marble_double'
  | 'arabesque_arch'
  | 'floral_border'
  | 'ribbon_pastel'
  | 'sport_shield'
  | 'tech_corners'
  | 'classic_diploma'
  | 'minimal_hairline'
  | 'islamic_dome'
  | 'floating_3d'
  | 'edu_card_frame';

export type TemplateMotifAsset =
  | 'trophy_gold'
  | 'crown_royal'
  | 'medal_ribbon'
  | 'stars_burst'
  | 'lantern_gold'
  | 'crescent_star'
  | 'flower_bouquet'
  | 'butterfly_garden'
  | 'princess_tiara'
  | 'rocket_space'
  | 'robot_future'
  | 'speed_car'
  | 'hero_badge'
  | 'academic_seal'
  | 'mosque_dome'
  | 'qalam_scroll'
  | 'book_qa'
  | 'brain_steps'
  | 'check_quiz'
  | 'none';

export type StudioColorMood = 'gold' | 'pastel' | 'blue' | 'dark' | 'ivory' | 'vibrant';
export type StudioOrientation = 'portrait' | 'landscape' | 'square';
export type StudioSizeId =
  | 'a4_portrait'
  | 'a4_landscape'
  | 'a5_portrait'
  | 'a6_card'
  | 'small_card'
  | 'flash_std'
  | 'square_1_1'
  | 'digital_4_5'
  | 'digital_16_9'
  | 'custom';

export type StudioImageMode = 'pinned' | 'inside' | 'background' | 'reference';
export type StudioImageFit = 'cover' | 'contain';
export type FlashcardKindId =
  | 'qa'
  | 'term_def'
  | 'concept'
  | 'image_label'
  | 'mcq'
  | 'tf'
  | 'fill_blank'
  | 'order_steps'
  | 'hint_card'
  | 'review'
  | 'memorize'
  | 'quiz'
  | 'info'
  | 'vocab'
  | 'grammar';

export type StudioLayerKey =
  | 'header'
  | 'title'
  | 'subtitle'
  | 'primary_name'
  | 'score_or_body'
  | 'encouragement'
  | 'motif'
  | 'image'
  | 'frame'
  | 'ornaments'
  | 'footer';

export interface StudioDesignTokens {
  bg: string;
  bg2: string;
  surface: string;
  ink: string;
  titleInk: string;
  muted: string;
  accent: string;
  accent2: string;
  border: string;
  badgeBg: string;
  badgeInk: string;
  dark: boolean;
}

export interface EnterpriseTemplate50 {
  id: string;
  slug: string;
  name: string;
  group: TemplateGroupId;
  cardMode: 'award' | 'flashcard' | 'both';
  orientation: StudioOrientation;
  colorMood: StudioColorMood;
  layoutArch: TemplateLayoutArch;
  bgStyle: TemplateBgStyle;
  frameAsset: TemplateFrameAsset;
  motifAsset: TemplateMotifAsset;
  palette: StudioDesignTokens;
  fontTitle: string;
  fontBody: string;
  defaultSize: StudioSizeId;
  supportedSizes: StudioSizeId[];
  keywords: string[];
  version: string;
}

export interface StudioLayerTransform {
  key: StudioLayerKey;
  label: string;
  visible: boolean;
  locked: boolean;
  x: number;
  y: number;
  scale: number;
  rotate: number;
  opacity: number;
  color?: string;
  align?: 'right' | 'center' | 'left';
  zIndex: number;
}

export interface StudioImageState {
  dataUrl: string;
  fileName: string;
  mode: StudioImageMode;
  fit: StudioImageFit;
  zoom: number;
  panX: number;
  panY: number;
  pinnedVisible: boolean;
}

export interface StudioAwardData {
  title: string;
  subtitle: string;
  studentName: string;
  schoolName: string;
  teacherName: string;
  gradeClass: string;
  subject: string;
  score: number;
  maxScore: number;
  customGradeLabel: string;
  encouragement: string;
  dateStr: string;
  hideNumericScore: boolean;
  showSignature: boolean;
}

export interface StudioFlashcardData {
  kind: FlashcardKindId;
  title: string;
  question: string;
  answer: string;
  explanation: string;
  hint: string;
  options: string[];
  correctIndex: number;
  terms: string;
  source: string;
  subject: string;
  unit: string;
  pageNumber: string;
  displayMode: 'single' | 'two_sided' | 'quiz';
  flipped: boolean;
  showHint: boolean;
}

export interface StudioGradeThreshold {
  minPct: number;
  label: string;
  tier: 'top' | 'excellent' | 'vgood' | 'good' | 'pass' | 'support';
}

export interface StudioProjectDoc {
  id: string;
  name: string;
  mode: StudioCardMode;
  templateId: string;
  sizeId: StudioSizeId;
  customWidth: number;
  customHeight: number;
  showBleed: boolean;
  showSafeGuides: boolean;
  fontTitle: string;
  fontBody: string;
  fontScale: number;
  paletteId: string;
  customColors?: Partial<StudioDesignTokens>;
  motifOverride?: TemplateMotifAsset;
  showOrnaments: boolean;
  showFrame: boolean;
  layers: StudioLayerTransform[];
  image: StudioImageState;
  award: StudioAwardData;
  flashcard: StudioFlashcardData;
  gradeThresholds: StudioGradeThreshold[];
  updatedAtIso: string;
}

export const TEMPLATE_GROUPS_7: Array<{ id: TemplateGroupId; code: string; name: string; icon: string; count: number }> = [
  { id: 'royal',       code: 'A', name: 'القوالب الملكية الفاخرة',    icon: '👑', count: 8 },
  { id: 'girly',       code: 'B', name: 'القوالب البناتية',           icon: '🌸', count: 7 },
  { id: 'boyish',      code: 'C', name: 'القوالب الصبيانية',          icon: '🚀', count: 7 },
  { id: 'academic',    code: 'D', name: 'الرسمية والأكاديمية',        icon: '🎓', count: 7 },
  { id: 'islamic',     code: 'E', name: 'الإسلامية والعربية',         icon: '🕌', count: 7 },
  { id: 'modern',      code: 'F', name: 'العصرية والملونة',           icon: '✨', count: 6 },
  { id: 'educational', code: 'G', name: 'القوالب التعليمية',          icon: '📚', count: 8 }
];

export const STUDIO_SIZES_10: Array<{ id: StudioSizeId; name: string; W: number; H: number; orient: StudioOrientation; mmW: number; mmH: number }> = [
  { id: 'digital_4_5',  name: 'رقمي عمودي 4:5 (الأفضل)',  W: 1080, H: 1350, orient: 'portrait',  mmW: 198, mmH: 248 },
  { id: 'square_1_1',   name: 'مربع 1:1 (واتساب/فيسبوك)', W: 1080, H: 1080, orient: 'square',    mmW: 190, mmH: 190 },
  { id: 'a4_portrait',  name: 'A4 عمودي للطباعة',          W: 1120, H: 1584, orient: 'portrait',  mmW: 210, mmH: 297 },
  { id: 'a4_landscape', name: 'A4 أفقي (شهادة رسمية)',     W: 1584, H: 1120, orient: 'landscape', mmW: 297, mmH: 210 },
  { id: 'a5_portrait',  name: 'A5 كتيّب وبطاقة',           W: 992,  H: 1404, orient: 'portrait',  mmW: 148, mmH: 210 },
  { id: 'a6_card',      name: 'A6 بطاقة بريدية',           W: 880,  H: 1240, orient: 'portrait',  mmW: 105, mmH: 148 },
  { id: 'small_card',   name: 'بطاقة صغيرة للجيب',         W: 900,  H: 640,  orient: 'landscape', mmW: 90,  mmH: 64  },
  { id: 'flash_std',    name: 'بطاقة تعليمية قياسية',      W: 1200, H: 840,  orient: 'landscape', mmW: 127, mmH: 89  },
  { id: 'digital_16_9', name: 'رقمي أفقي 16:9 (سبورة)',    W: 1600, H: 900,  orient: 'landscape', mmW: 280, mmH: 158 },
  { id: 'custom',       name: 'مقاس مخصّص (px)',           W: 1080, H: 1350, orient: 'portrait',  mmW: 210, mmH: 297 }
];

export const STUDIO_ARABIC_FONTS: Array<{ id: string; name: string; styleAr: string }> = [
  { id: 'Cairo',                name: 'Cairo — هندسي عصري',           styleAr: 'هندسي واضح' },
  { id: 'Amiri',                name: 'Amiri — نسخ عربي فاخر',        styleAr: 'نسخ كلاسيكي' },
  { id: 'IBM Plex Sans Arabic', name: 'IBM Plex — رسمي أكاديمي',      styleAr: 'نسخ حديث للقراءة' },
  { id: 'Tajawal',              name: 'Tajawal — بسيط ناعم',          styleAr: 'بسيط للقراءة' },
  { id: 'Reem Kufi',            name: 'Reem Kufi — كوفي للعناوين',    styleAr: 'كوفي زخرفي' },
  { id: 'Aref Ruqaa',           name: 'Aref Ruqaa — رقعة وتوقيع',     styleAr: 'زخرفي للعناوين' }
];

export const STUDIO_COLOR_PALETTES_12: Array<{ id: string; name: string; tokens: StudioDesignTokens }> = [
  { id: 'pal_royal_gold',   name: 'ذهبي ملكي',    tokens: { bg: '#092B22', bg2: '#051A14', surface: '#FAF5E6', ink: '#14261E', titleInk: '#0D3B2E', muted: '#4B5E55', accent: '#C89B3C', accent2: '#0F766E', border: '#D4AF37', badgeBg: '#0D3B2E', badgeInk: '#FDE68A', dark: false } },
  { id: 'pal_emerald',      name: 'زمردي فاخر',   tokens: { bg: '#064E3B', bg2: '#022C22', surface: '#F0FDF4', ink: '#064E3B', titleInk: '#065F46', muted: '#3F6258', accent: '#10B981', accent2: '#D97706', border: '#34D399', badgeBg: '#065F46', badgeInk: '#FFFFFF', dark: false } },
  { id: 'pal_soft_pink',    name: 'وردي ناعم',    tokens: { bg: '#FFF1F2', bg2: '#FCE7F3', surface: '#FFFFFF', ink: '#4C0519', titleInk: '#9D174D', muted: '#881337', accent: '#EC4899', accent2: '#F472B6', border: '#F9A8D4', badgeBg: '#BE185D', badgeInk: '#FFFFFF', dark: false } },
  { id: 'pal_royal_purple', name: 'بنفسجي ملكي',  tokens: { bg: '#2E1065', bg2: '#4C1D95', surface: '#FAF5FF', ink: '#2E1065', titleInk: '#5B21B6', muted: '#6D28D9', accent: '#A855F7', accent2: '#F59E0B', border: '#C084FC', badgeBg: '#5B21B6', badgeInk: '#FFFFFF', dark: false } },
  { id: 'pal_sky_blue',     name: 'أزرق سماوي',   tokens: { bg: '#E0F2FE', bg2: '#BAE6FD', surface: '#FFFFFF', ink: '#0C4A6E', titleInk: '#0369A1', muted: '#33658A', accent: '#0284C7', accent2: '#38BDF8', border: '#7DD3FC', badgeBg: '#0369A1', badgeInk: '#FFFFFF', dark: false } },
  { id: 'pal_navy_acad',    name: 'كحلي أكاديمي', tokens: { bg: '#0F172A', bg2: '#1E3A8A', surface: '#F8FAFC', ink: '#0F172A', titleInk: '#1E3A8A', muted: '#475569', accent: '#2563EB', accent2: '#94A3B8', border: '#CBD5E1', badgeBg: '#1E3A8A', badgeInk: '#FFFFFF', dark: false } },
  { id: 'pal_black_gold',   name: 'أسود وذهبي',   tokens: { bg: '#0A0A0D', bg2: '#1C1917', surface: '#171512', ink: '#F5F5F4', titleInk: '#FDE68A', muted: '#D6D3D1', accent: '#EAB308', accent2: '#CA8A04', border: '#D4AF37', badgeBg: '#EAB308', badgeInk: '#111827', dark: true } },
  { id: 'pal_white_silver', name: 'أبيض وفضي',    tokens: { bg: '#F8FAFC', bg2: '#E2E8F0', surface: '#FFFFFF', ink: '#0F172A', titleInk: '#1E293B', muted: '#475569', accent: '#475569', accent2: '#94A3B8', border: '#CBD5E1', badgeBg: '#1E293B', badgeInk: '#FFFFFF', dark: false } },
  { id: 'pal_beige_marble', name: 'بيج ورخامي',   tokens: { bg: '#F7F1E3', bg2: '#EAE0CC', surface: '#FFFDF8', ink: '#292117', titleInk: '#5C3D18', muted: '#6E5A42', accent: '#B48332', accent2: '#8B5E2A', border: '#D9C29C', badgeBg: '#7A5222', badgeInk: '#FFFBEB', dark: false } },
  { id: 'pal_pastel',       name: 'باستيل هادئ',  tokens: { bg: '#FEF9C3', bg2: '#FCE7F3', surface: '#FFFFFF', ink: '#334155', titleInk: '#0F766E', muted: '#64748B', accent: '#14B8A6', accent2: '#F472B6', border: '#99F6E4', badgeBg: '#0F766E', badgeInk: '#FFFFFF', dark: false } },
  { id: 'pal_nature',       name: 'ألوان طبيعية', tokens: { bg: '#ECFCCB', bg2: '#D9F99D', surface: '#FFFFFF', ink: '#1A2E05', titleInk: '#365314', muted: '#4D7C0F', accent: '#65A30D', accent2: '#15803D', border: '#A3E635', badgeBg: '#365314', badgeInk: '#FFFFFF', dark: false } },
  { id: 'pal_modern_vib',   name: 'ألوان عصرية',  tokens: { bg: '#1E1B4B', bg2: '#312E81', surface: '#FFFFFF', ink: '#1E1B4B', titleInk: '#4338CA', muted: '#475569', accent: '#F97316', accent2: '#06B6D4', border: '#818CF8', badgeBg: '#EA580C', badgeInk: '#FFFFFF', dark: false } }
];

const ALL_SIZES: StudioSizeId[] = ['digital_4_5', 'square_1_1', 'a4_portrait', 'a4_landscape', 'a5_portrait', 'a6_card', 'small_card', 'flash_std', 'digital_16_9', 'custom'];

/**
 * 50 GENUINELY DISTINCT ENTERPRISE TEMPLATES ACROSS 7 MANDATORY CATEGORIES (8+7+7+7+7+6+8 = 50).
 * Every template combines a distinct layoutArch + bgStyle + frameAsset + motifAsset + palette + typography.
 */
export const ENTERPRISE_TEMPLATES_50: EnterpriseTemplate50[] = [
  // ================= GROUP A: القوالب الملكية الفاخرة (8) =================
  {
    id: 'tpl_01', slug: 'royal_gold_emerald', name: 'الملكي الذهبي مع الأخضر الزمردي', group: 'royal', cardMode: 'award',
    orientation: 'portrait', colorMood: 'gold', layoutArch: 'royal_plaque', bgStyle: 'emerald_velvet', frameAsset: 'gold_ornate', motifAsset: 'trophy_gold',
    palette: { bg: '#082A21', bg2: '#031712', surface: '#FAF4E4', ink: '#14261E', titleInk: '#0D4334', muted: '#486055', accent: '#D4AF37', accent2: '#0F766E', border: '#D4AF37', badgeBg: '#0D4334', badgeInk: '#FDE68A', dark: false },
    fontTitle: 'Amiri', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['ملكي', 'ذهبي', 'زمردي', 'فاخر', 'تكريم'], version: '1.0'
  },
  {
    id: 'tpl_02', slug: 'royal_white_marble_gold', name: 'الرخام الأبيض والعروق الذهبية', group: 'royal', cardMode: 'award',
    orientation: 'portrait', colorMood: 'ivory', layoutArch: 'marble_columns', bgStyle: 'marble_gold', frameAsset: 'marble_double', motifAsset: 'crown_royal',
    palette: { bg: '#FBF8F1', bg2: '#EFE6D5', surface: '#FFFFFF', ink: '#1F1B14', titleInk: '#7A541C', muted: '#645643', accent: '#C6973F', accent2: '#8C6223', border: '#D9BC7E', badgeBg: '#8C6223', badgeInk: '#FFFBEB', dark: false },
    fontTitle: 'Amiri', fontBody: 'IBM Plex Sans Arabic', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['رخام', 'أبيض', 'ذهبي', 'عروق', 'فخم'], version: '1.0'
  },
  {
    id: 'tpl_03', slug: 'royal_black_gold', name: 'الأسود الملكي والذهبي', group: 'royal', cardMode: 'award',
    orientation: 'square', colorMood: 'dark', layoutArch: 'royal_plaque', bgStyle: 'obsidian_luxury', frameAsset: 'gold_ornate', motifAsset: 'medal_ribbon',
    palette: { bg: '#0B0B0E', bg2: '#1C1914', surface: '#161411', ink: '#F5F3EE', titleInk: '#FDE68A', muted: '#D1C7B7', accent: '#EAB308', accent2: '#CA8A04', border: '#D4AF37', badgeBg: '#EAB308', badgeInk: '#111111', dark: true },
    fontTitle: 'Cairo', fontBody: 'Cairo', defaultSize: 'square_1_1', supportedSizes: ALL_SIZES, keywords: ['أسود', 'ذهبي', 'ملكي', 'ليلي'], version: '1.0'
  },
  {
    id: 'tpl_04', slug: 'royal_blue_silver', name: 'الأزرق الملكي والفضي', group: 'royal', cardMode: 'award',
    orientation: 'landscape', colorMood: 'blue', layoutArch: 'diploma_classic', bgStyle: 'royal_silk', frameAsset: 'marble_double', motifAsset: 'academic_seal',
    palette: { bg: '#0C1E47', bg2: '#1E3A8A', surface: '#F8FAFC', ink: '#0F172A', titleInk: '#1E3A8A', muted: '#475569', accent: '#94A3B8', accent2: '#2563EB', border: '#CBD5E1', badgeBg: '#1E3A8A', badgeInk: '#F8FAFC', dark: false },
    fontTitle: 'Amiri', fontBody: 'IBM Plex Sans Arabic', defaultSize: 'a4_landscape', supportedSizes: ALL_SIZES, keywords: ['أزرق', 'ملكي', 'فضي', 'شهادة'], version: '1.0'
  },
  {
    id: 'tpl_05', slug: 'royal_islamic_palace', name: 'القصر الإسلامي والزخارف الأرابيسكية', group: 'royal', cardMode: 'award',
    orientation: 'portrait', colorMood: 'gold', layoutArch: 'arch_palace', bgStyle: 'arabesque_palace', frameAsset: 'arabesque_arch', motifAsset: 'lantern_gold',
    palette: { bg: '#F5ECD8', bg2: '#E4D1B0', surface: '#FFFDF7', ink: '#2A2013', titleInk: '#0F5132', muted: '#5F4B32', accent: '#C4902E', accent2: '#146C43', border: '#C9A255', badgeBg: '#0F5132', badgeInk: '#FEF3C7', dark: false },
    fontTitle: 'Amiri', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['قصر', 'إسلامي', 'أرابيسك', 'زخارف'], version: '1.0'
  },
  {
    id: 'tpl_06', slug: 'royal_golden_cup', name: 'الكأس الذهبي والإطار المزخرف', group: 'royal', cardMode: 'award',
    orientation: 'portrait', colorMood: 'gold', layoutArch: 'hero_shield', bgStyle: 'marble_gold', frameAsset: 'gold_ornate', motifAsset: 'trophy_gold',
    palette: { bg: '#FFFBEB', bg2: '#FEF3C7', surface: '#FFFFFF', ink: '#271C0B', titleInk: '#92400E', muted: '#78350F', accent: '#D97706', accent2: '#B45309', border: '#F59E0B', badgeBg: '#B45309', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Cairo', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['كأس', 'ذهبي', 'إطار', 'تفوق'], version: '1.0'
  },
  {
    id: 'tpl_07', slug: 'royal_arabic_manuscript', name: 'المخطوطات العربية الفاخرة', group: 'royal', cardMode: 'award',
    orientation: 'portrait', colorMood: 'ivory', layoutArch: 'andalus_mihrab', bgStyle: 'parchment_calligraphy', frameAsset: 'arabesque_arch', motifAsset: 'qalam_scroll',
    palette: { bg: '#F2E5CA', bg2: '#DEC79D', surface: '#FAF3E3', ink: '#2B1D0E', titleInk: '#6B240C', muted: '#695136', accent: '#9A3412', accent2: '#B48332', border: '#B9935A', badgeBg: '#6B240C', badgeInk: '#FEF3C7', dark: false },
    fontTitle: 'Aref Ruqaa', fontBody: 'Amiri', defaultSize: 'a4_portrait', supportedSizes: ALL_SIZES, keywords: ['مخطوطة', 'عربية', 'تراث', 'فاخر'], version: '1.0'
  },
  {
    id: 'tpl_08', slug: 'royal_3d_sculpted', name: 'التصميم الملكي ثلاثي الأبعاد', group: 'royal', cardMode: 'award',
    orientation: 'portrait', colorMood: 'gold', layoutArch: 'bento_3d', bgStyle: 'emerald_velvet', frameAsset: 'floating_3d', motifAsset: 'crown_royal',
    palette: { bg: '#132A2E', bg2: '#0B1A1D', surface: '#FDFBF5', ink: '#132A2E', titleInk: '#0D4A42', muted: '#4A6368', accent: '#E5A93C', accent2: '#15803D', border: '#E5A93C', badgeBg: '#E5A93C', badgeInk: '#111827', dark: false },
    fontTitle: 'Cairo', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['ملكي', 'ثلاثي الأبعاد', '3D', 'بارز'], version: '1.0'
  },

  // ================= GROUP B: القوالب البناتية (7) =================
  {
    id: 'tpl_09', slug: 'girly_royal_pink', name: 'الوردي الملكي', group: 'girly', cardMode: 'award',
    orientation: 'portrait', colorMood: 'pastel', layoutArch: 'royal_plaque', bgStyle: 'botanical_blush', frameAsset: 'floral_border', motifAsset: 'crown_royal',
    palette: { bg: '#FFF0F5', bg2: '#FCE7F3', surface: '#FFFFFF', ink: '#4C0519', titleInk: '#9D174D', muted: '#831843', accent: '#DB2777', accent2: '#F59E0B', border: '#F472B6', badgeBg: '#BE185D', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Amiri', fontBody: 'Tajawal', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['بناتي', 'وردي', 'ملكي', 'طالبة'], version: '1.0'
  },
  {
    id: 'tpl_10', slug: 'girly_purple_stars', name: 'البنفسجي والنجوم', group: 'girly', cardMode: 'award',
    orientation: 'square', colorMood: 'pastel', layoutArch: 'cosmic_orbit', bgStyle: 'starry_pastel', frameAsset: 'ribbon_pastel', motifAsset: 'stars_burst',
    palette: { bg: '#F5F3FF', bg2: '#EDE9FE', surface: '#FFFFFF', ink: '#2E1065', titleInk: '#6D28D9', muted: '#5B21B6', accent: '#8B5CF6', accent2: '#EC4899', border: '#C4B5FD', badgeBg: '#6D28D9', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Tajawal', fontBody: 'Tajawal', defaultSize: 'square_1_1', supportedSizes: ALL_SIZES, keywords: ['بنفسجي', 'نجوم', 'بنات'], version: '1.0'
  },
  {
    id: 'tpl_11', slug: 'girly_flowers_leaves', name: 'الزهور والأوراق', group: 'girly', cardMode: 'award',
    orientation: 'portrait', colorMood: 'pastel', layoutArch: 'botanical_wreath', bgStyle: 'botanical_blush', frameAsset: 'floral_border', motifAsset: 'flower_bouquet',
    palette: { bg: '#FDFCF7', bg2: '#F0FDF4', surface: '#FFFFFF', ink: '#1E293B', titleInk: '#15803D', muted: '#475569', accent: '#E11D48', accent2: '#16A34A', border: '#86EFAC', badgeBg: '#15803D', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Amiri', fontBody: 'Tajawal', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['زهور', 'أوراق', 'ربيع', 'ورد'], version: '1.0'
  },
  {
    id: 'tpl_12', slug: 'girly_butterflies_garden', name: 'الفراشات والحدائق', group: 'girly', cardMode: 'award',
    orientation: 'portrait', colorMood: 'pastel', layoutArch: 'pastel_ribbons', bgStyle: 'garden_butterflies', frameAsset: 'floral_border', motifAsset: 'butterfly_garden',
    palette: { bg: '#ECFEFF', bg2: '#FCE7F3', surface: '#FFFFFF', ink: '#164E63', titleInk: '#0E7490', muted: '#475569', accent: '#EC4899', accent2: '#06B6D4', border: '#A5F3FC', badgeBg: '#0E7490', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Tajawal', fontBody: 'Tajawal', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['فراشات', 'حدائق', 'بناتي'], version: '1.0'
  },
  {
    id: 'tpl_13', slug: 'girly_pearl_roses', name: 'اللؤلؤ والورود', group: 'girly', cardMode: 'award',
    orientation: 'portrait', colorMood: 'ivory', layoutArch: 'marble_columns', bgStyle: 'pearl_roses', frameAsset: 'marble_double', motifAsset: 'flower_bouquet',
    palette: { bg: '#FFFBF7', bg2: '#FDE8EF', surface: '#FFFFFF', ink: '#3B1D2A', titleInk: '#9F1239', muted: '#6B4C59', accent: '#D4AF37', accent2: '#F43F5E', border: '#FBCFE8', badgeBg: '#9F1239', badgeInk: '#FFFBEB', dark: false },
    fontTitle: 'Amiri', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['لؤلؤ', 'ورود', 'أنيق'], version: '1.0'
  },
  {
    id: 'tpl_14', slug: 'girly_princess_crown', name: 'الأميرة والتاج', group: 'girly', cardMode: 'award',
    orientation: 'square', colorMood: 'pastel', layoutArch: 'arch_palace', bgStyle: 'starry_pastel', frameAsset: 'gold_ornate', motifAsset: 'princess_tiara',
    palette: { bg: '#FDF2F8', bg2: '#F3E8FF', surface: '#FFFFFF', ink: '#4A044E', titleInk: '#A21CAF', muted: '#701A75', accent: '#EAB308', accent2: '#D946EF', border: '#F0ABFC', badgeBg: '#A21CAF', badgeInk: '#FEF9C3', dark: false },
    fontTitle: 'Tajawal', fontBody: 'Tajawal', defaultSize: 'square_1_1', supportedSizes: ALL_SIZES, keywords: ['أميرة', 'تاج', 'متفوقة'], version: '1.0'
  },
  {
    id: 'tpl_15', slug: 'girly_soft_pastel', name: 'ألوان الباستيل الناعمة', group: 'girly', cardMode: 'both',
    orientation: 'portrait', colorMood: 'pastel', layoutArch: 'pastel_ribbons', bgStyle: 'garden_butterflies', frameAsset: 'ribbon_pastel', motifAsset: 'stars_burst',
    palette: { bg: '#FEFCE8', bg2: '#FDF2F8', surface: '#FFFFFF', ink: '#334155', titleInk: '#0F766E', muted: '#64748B', accent: '#14B8A6', accent2: '#F472B6', border: '#99F6E4', badgeBg: '#0F766E', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Tajawal', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['باستيل', 'ناعم', 'هادئ'], version: '1.0'
  },

  // ================= GROUP C: القوالب الصبيانية (7) =================
  {
    id: 'tpl_16', slug: 'boyish_sport_blue', name: 'الأزرق الرياضي', group: 'boyish', cardMode: 'award',
    orientation: 'square', colorMood: 'blue', layoutArch: 'hero_shield', bgStyle: 'sport_diagonal', frameAsset: 'sport_shield', motifAsset: 'hero_badge',
    palette: { bg: '#0C4A6E', bg2: '#0284C7', surface: '#FFFFFF', ink: '#0F172A', titleInk: '#0369A1', muted: '#475569', accent: '#F97316', accent2: '#0EA5E9', border: '#38BDF8', badgeBg: '#0369A1', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Cairo', fontBody: 'Cairo', defaultSize: 'square_1_1', supportedSizes: ALL_SIZES, keywords: ['أزرق', 'رياضي', 'صبيان', 'بطل'], version: '1.0'
  },
  {
    id: 'tpl_17', slug: 'boyish_space_planets', name: 'الفضاء والكواكب', group: 'boyish', cardMode: 'award',
    orientation: 'portrait', colorMood: 'dark', layoutArch: 'cosmic_orbit', bgStyle: 'space_cosmos', frameAsset: 'tech_corners', motifAsset: 'rocket_space',
    palette: { bg: '#0B1026', bg2: '#1E1B4B', surface: '#131B3A', ink: '#F8FAFC', titleInk: '#FDE047', muted: '#CBD5E1', accent: '#38BDF8', accent2: '#F59E0B', border: '#60A5FA', badgeBg: '#2563EB', badgeInk: '#FFFFFF', dark: true },
    fontTitle: 'Cairo', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['فضاء', 'كواكب', 'صاروخ', 'نجوم'], version: '1.0'
  },
  {
    id: 'tpl_18', slug: 'boyish_robots_future', name: 'الروبوتات والمستقبل', group: 'boyish', cardMode: 'award',
    orientation: 'portrait', colorMood: 'blue', layoutArch: 'bento_3d', bgStyle: 'tech_circuit', frameAsset: 'tech_corners', motifAsset: 'robot_future',
    palette: { bg: '#0F172A', bg2: '#0E7490', surface: '#F8FAFC', ink: '#0F172A', titleInk: '#0E7490', muted: '#475569', accent: '#06B6D4', accent2: '#6366F1', border: '#22D3EE', badgeBg: '#0E7490', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'IBM Plex Sans Arabic', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['روبوت', 'مستقبل', 'تقنية', 'ذكاء'], version: '1.0'
  },
  {
    id: 'tpl_19', slug: 'boyish_cars_speed', name: 'السيارات والسرعة', group: 'boyish', cardMode: 'award',
    orientation: 'landscape', colorMood: 'vibrant', layoutArch: 'hero_shield', bgStyle: 'speed_track', frameAsset: 'sport_shield', motifAsset: 'speed_car',
    palette: { bg: '#18181B', bg2: '#991B1B', surface: '#FFFFFF', ink: '#18181B', titleInk: '#B91C1C', muted: '#52525B', accent: '#EF4444', accent2: '#F59E0B', border: '#FCA5A5', badgeBg: '#B91C1C', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Cairo', fontBody: 'Cairo', defaultSize: 'digital_16_9', supportedSizes: ALL_SIZES, keywords: ['سيارات', 'سرعة', 'سباق', 'حماس'], version: '1.0'
  },
  {
    id: 'tpl_20', slug: 'boyish_heroes_stars', name: 'الأبطال والنجوم', group: 'boyish', cardMode: 'award',
    orientation: 'square', colorMood: 'vibrant', layoutArch: 'royal_plaque', bgStyle: 'sport_diagonal', frameAsset: 'floating_3d', motifAsset: 'stars_burst',
    palette: { bg: '#1E3A8A', bg2: '#312E81', surface: '#FFFDF5', ink: '#1E293B', titleInk: '#1D4ED8', muted: '#475569', accent: '#F59E0B', accent2: '#EF4444', border: '#FBBF24', badgeBg: '#D97706', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Cairo', fontBody: 'Cairo', defaultSize: 'square_1_1', supportedSizes: ALL_SIZES, keywords: ['أبطال', 'نجوم', 'شجاع'], version: '1.0'
  },
  {
    id: 'tpl_21', slug: 'boyish_trophy_medal', name: 'الكأس والميدالية', group: 'boyish', cardMode: 'award',
    orientation: 'portrait', colorMood: 'gold', layoutArch: 'bento_3d', bgStyle: 'navy_silver', frameAsset: 'sport_shield', motifAsset: 'medal_ribbon',
    palette: { bg: '#0F2942', bg2: '#1D4ED8', surface: '#FFFFFF', ink: '#0F172A', titleInk: '#0F2942', muted: '#475569', accent: '#EAB308', accent2: '#10B981', border: '#FACC15', badgeBg: '#0F2942', badgeInk: '#FDE047', dark: false },
    fontTitle: 'Cairo', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['كأس', 'ميدالية', 'فائز'], version: '1.0'
  },
  {
    id: 'tpl_22', slug: 'boyish_dark_blue_silver', name: 'الأزرق الداكن والفضي', group: 'boyish', cardMode: 'award',
    orientation: 'portrait', colorMood: 'dark', layoutArch: 'swiss_exec', bgStyle: 'navy_silver', frameAsset: 'tech_corners', motifAsset: 'hero_badge',
    palette: { bg: '#0B132B', bg2: '#1C2541', surface: '#15203B', ink: '#F1F5F9', titleInk: '#E2E8F0', muted: '#94A3B8', accent: '#38BDF8', accent2: '#CBD5E1', border: '#64748B', badgeBg: '#38BDF8', badgeInk: '#0B132B', dark: true },
    fontTitle: 'IBM Plex Sans Arabic', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['أزرق داكن', 'فضي', 'شباب'], version: '1.0'
  },

  // ================= GROUP D: القوالب الرسمية والأكاديمية (7) =================
  {
    id: 'tpl_23', slug: 'acad_classic_cert', name: 'الشهادة الأكاديمية الكلاسيكية', group: 'academic', cardMode: 'award',
    orientation: 'landscape', colorMood: 'ivory', layoutArch: 'diploma_classic', bgStyle: 'ivory_academic', frameAsset: 'classic_diploma', motifAsset: 'academic_seal',
    palette: { bg: '#FAF7F0', bg2: '#EFE8D8', surface: '#FFFFFF', ink: '#1E293B', titleInk: '#7F1D1D', muted: '#57534E', accent: '#B45309', accent2: '#7F1D1D', border: '#C9A255', badgeBg: '#7F1D1D', badgeInk: '#FEF3C7', dark: false },
    fontTitle: 'Amiri', fontBody: 'IBM Plex Sans Arabic', defaultSize: 'a4_landscape', supportedSizes: ALL_SIZES, keywords: ['شهادة', 'أكاديمية', 'كلاسيكية', 'رسمية'], version: '1.0'
  },
  {
    id: 'tpl_24', slug: 'acad_white_gold', name: 'الأبيض والذهبي', group: 'academic', cardMode: 'award',
    orientation: 'portrait', colorMood: 'ivory', layoutArch: 'marble_columns', bgStyle: 'ivory_academic', frameAsset: 'gold_ornate', motifAsset: 'trophy_gold',
    palette: { bg: '#FFFFFF', bg2: '#FBF9F4', surface: '#FFFFFF', ink: '#1E293B', titleInk: '#854D0E', muted: '#64748B', accent: '#CA8A04', accent2: '#EAB308', border: '#E5C675', badgeBg: '#854D0E', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Amiri', fontBody: 'Cairo', defaultSize: 'a4_portrait', supportedSizes: ALL_SIZES, keywords: ['أبيض', 'ذهبي', 'نقي'], version: '1.0'
  },
  {
    id: 'tpl_25', slug: 'acad_navy_silver', name: 'الكحلي والفضي', group: 'academic', cardMode: 'award',
    orientation: 'landscape', colorMood: 'blue', layoutArch: 'diploma_classic', bgStyle: 'navy_silver', frameAsset: 'classic_diploma', motifAsset: 'academic_seal',
    palette: { bg: '#0F172A', bg2: '#1E293B', surface: '#FFFFFF', ink: '#0F172A', titleInk: '#0F172A', muted: '#475569', accent: '#64748B', accent2: '#334155', border: '#94A3B8', badgeBg: '#0F172A', badgeInk: '#F1F5F9', dark: false },
    fontTitle: 'IBM Plex Sans Arabic', fontBody: 'IBM Plex Sans Arabic', defaultSize: 'a4_landscape', supportedSizes: ALL_SIZES, keywords: ['كحلي', 'فضي', 'جامعي'], version: '1.0'
  },
  {
    id: 'tpl_26', slug: 'acad_beige_marble', name: 'البيج والرخام', group: 'academic', cardMode: 'award',
    orientation: 'portrait', colorMood: 'ivory', layoutArch: 'royal_plaque', bgStyle: 'marble_gold', frameAsset: 'marble_double', motifAsset: 'medal_ribbon',
    palette: { bg: '#F4EDE1', bg2: '#E7DAC6', surface: '#FFFDF9', ink: '#292524', titleInk: '#574129', muted: '#78716C', accent: '#A16207', accent2: '#78350F', border: '#D6C3A5', badgeBg: '#574129', badgeInk: '#FFFBEB', dark: false },
    fontTitle: 'Amiri', fontBody: 'IBM Plex Sans Arabic', defaultSize: 'a4_portrait', supportedSizes: ALL_SIZES, keywords: ['بيج', 'رخام', 'دافئ'], version: '1.0'
  },
  {
    id: 'tpl_27', slug: 'acad_modern_university', name: 'التصميم الجامعي الحديث', group: 'academic', cardMode: 'both',
    orientation: 'landscape', colorMood: 'blue', layoutArch: 'swiss_exec', bgStyle: 'clean_edu_grid', frameAsset: 'minimal_hairline', motifAsset: 'academic_seal',
    palette: { bg: '#F1F5F9', bg2: '#E2E8F0', surface: '#FFFFFF', ink: '#0F172A', titleInk: '#1D4ED8', muted: '#475569', accent: '#2563EB', accent2: '#0F766E', border: '#CBD5E1', badgeBg: '#1D4ED8', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'IBM Plex Sans Arabic', fontBody: 'IBM Plex Sans Arabic', defaultSize: 'a4_landscape', supportedSizes: ALL_SIZES, keywords: ['جامعي', 'حديث', 'أكاديمي'], version: '1.0'
  },
  {
    id: 'tpl_28', slug: 'acad_formal_minimal', name: 'التصميم الرسمي البسيط', group: 'academic', cardMode: 'both',
    orientation: 'portrait', colorMood: 'ivory', layoutArch: 'swiss_exec', bgStyle: 'ivory_academic', frameAsset: 'minimal_hairline', motifAsset: 'none',
    palette: { bg: '#FFFFFF', bg2: '#F8FAFC', surface: '#FFFFFF', ink: '#111827', titleInk: '#111827', muted: '#4B5563', accent: '#0F766E', accent2: '#374151', border: '#E5E7EB', badgeBg: '#111827', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'IBM Plex Sans Arabic', fontBody: 'IBM Plex Sans Arabic', defaultSize: 'a4_portrait', supportedSizes: ALL_SIZES, keywords: ['رسمي', 'بسيط', 'مينيمال'], version: '1.0'
  },
  {
    id: 'tpl_29', slug: 'acad_enterprise_pro', name: 'التصميم المؤسسي الاحترافي', group: 'academic', cardMode: 'both',
    orientation: 'landscape', colorMood: 'blue', layoutArch: 'bento_3d', bgStyle: 'royal_silk', frameAsset: 'minimal_hairline', motifAsset: 'academic_seal',
    palette: { bg: '#EFF6FF', bg2: '#DBEAFE', surface: '#FFFFFF', ink: '#0F172A', titleInk: '#1E40AF', muted: '#475569', accent: '#0284C7', accent2: '#1E40AF', border: '#93C5FD', badgeBg: '#1E40AF', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Cairo', fontBody: 'IBM Plex Sans Arabic', defaultSize: 'a4_landscape', supportedSizes: ALL_SIZES, keywords: ['مؤسسي', 'احترافي', 'شركات', 'مدارس'], version: '1.0'
  },

  // ================= GROUP E: القوالب الإسلامية والعربية (7) =================
  {
    id: 'tpl_30', slug: 'islamic_geometric', name: 'الزخارف الإسلامية الهندسية', group: 'islamic', cardMode: 'both',
    orientation: 'portrait', colorMood: 'gold', layoutArch: 'andalus_mihrab', bgStyle: 'andalus_mosaic', frameAsset: 'arabesque_arch', motifAsset: 'mosque_dome',
    palette: { bg: '#063B2F', bg2: '#04251E', surface: '#FCF9F0', ink: '#0F2922', titleInk: '#065F46', muted: '#4B635B', accent: '#D4AF37', accent2: '#059669', border: '#C9A255', badgeBg: '#065F46', badgeInk: '#FEF3C7', dark: false },
    fontTitle: 'Amiri', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['إسلامي', 'هندسي', 'زخارف'], version: '1.0'
  },
  {
    id: 'tpl_31', slug: 'islamic_crescent_lanterns', name: 'الهلال والفوانيس', group: 'islamic', cardMode: 'both',
    orientation: 'portrait', colorMood: 'dark', layoutArch: 'arch_palace', bgStyle: 'lantern_crescent', frameAsset: 'islamic_dome', motifAsset: 'lantern_gold',
    palette: { bg: '#0B1D39', bg2: '#132A4F', surface: '#102445', ink: '#F8FAFC', titleInk: '#FDE68A', muted: '#CBD5E1', accent: '#F59E0B', accent2: '#38BDF8', border: '#F59E0B', badgeBg: '#F59E0B', badgeInk: '#0B1D39', dark: true },
    fontTitle: 'Amiri', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['هلال', 'فوانيس', 'رمضان', 'قرآن'], version: '1.0'
  },
  {
    id: 'tpl_32', slug: 'islamic_arches_domes', name: 'الأقواس والقباب', group: 'islamic', cardMode: 'award',
    orientation: 'portrait', colorMood: 'ivory', layoutArch: 'arch_palace', bgStyle: 'arabesque_palace', frameAsset: 'islamic_dome', motifAsset: 'mosque_dome',
    palette: { bg: '#F7EFE0', bg2: '#E9D8BC', surface: '#FFFDF8', ink: '#261D12', titleInk: '#0F766E', muted: '#5C4D3B', accent: '#B48332', accent2: '#0F766E', border: '#C7A266', badgeBg: '#0F766E', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Amiri', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['أقواس', 'قباب', 'مسجد', 'توحيد'], version: '1.0'
  },
  {
    id: 'tpl_33', slug: 'islamic_arabic_calligraphy', name: 'الخط العربي والزخرفة', group: 'islamic', cardMode: 'both',
    orientation: 'square', colorMood: 'ivory', layoutArch: 'marble_columns', bgStyle: 'parchment_calligraphy', frameAsset: 'gold_ornate', motifAsset: 'qalam_scroll',
    palette: { bg: '#FAF3E6', bg2: '#EADBC0', surface: '#FFFFFF', ink: '#291D12', titleInk: '#7C2D12', muted: '#6B5744', accent: '#C2410C', accent2: '#B48332', border: '#D4B07A', badgeBg: '#7C2D12', badgeInk: '#FEF3C7', dark: false },
    fontTitle: 'Aref Ruqaa', fontBody: 'Amiri', defaultSize: 'square_1_1', supportedSizes: ALL_SIZES, keywords: ['خط عربي', 'زخرفة', 'كوفي', 'رقعة'], version: '1.0'
  },
  {
    id: 'tpl_34', slug: 'islamic_andalusian', name: 'الطراز الأندلسي', group: 'islamic', cardMode: 'both',
    orientation: 'portrait', colorMood: 'blue', layoutArch: 'andalus_mihrab', bgStyle: 'andalus_mosaic', frameAsset: 'arabesque_arch', motifAsset: 'crescent_star',
    palette: { bg: '#0E4F5C', bg2: '#08333D', surface: '#FAF7F0', ink: '#122E34', titleInk: '#0E4F5C', muted: '#49676E', accent: '#D97706', accent2: '#0891B2', border: '#D99B26', badgeBg: '#0E4F5C', badgeInk: '#FEF3C7', dark: false },
    fontTitle: 'Reem Kufi', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['أندلسي', 'فسيفساء', 'تراث'], version: '1.0'
  },
  {
    id: 'tpl_35', slug: 'islamic_golden_style', name: 'الطراز الإسلامي الذهبي', group: 'islamic', cardMode: 'award',
    orientation: 'portrait', colorMood: 'gold', layoutArch: 'royal_plaque', bgStyle: 'lantern_crescent', frameAsset: 'gold_ornate', motifAsset: 'crescent_star',
    palette: { bg: '#2B1F0E', bg2: '#171007', surface: '#FFFDF5', ink: '#2B1F0E', titleInk: '#854D0E', muted: '#6B583E', accent: '#D4AF37', accent2: '#A16207', border: '#EAB308', badgeBg: '#A16207', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Amiri', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['إسلامي', 'ذهبي', 'قرآن', 'حفظ'], version: '1.0'
  },
  {
    id: 'tpl_36', slug: 'islamic_eastern_heritage', name: 'الطراز الشرقي التراثي', group: 'islamic', cardMode: 'both',
    orientation: 'portrait', colorMood: 'ivory', layoutArch: 'arch_palace', bgStyle: 'parchment_calligraphy', frameAsset: 'islamic_dome', motifAsset: 'lantern_gold',
    palette: { bg: '#F3E8D6', bg2: '#E1CBA8', surface: '#FFFBF2', ink: '#2E1E12', titleInk: '#881337', muted: '#6D5442', accent: '#B45309', accent2: '#881337', border: '#C9A063', badgeBg: '#881337', badgeInk: '#FEF3C7', dark: false },
    fontTitle: 'Amiri', fontBody: 'Tajawal', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['شرقي', 'تراثي', 'شامي', 'عربي'], version: '1.0'
  },

  // ================= GROUP F: القوالب العصرية والملونة (6) =================
  {
    id: 'tpl_37', slug: 'modern_3d_style', name: 'التصميم ثلاثي الأبعاد', group: 'modern', cardMode: 'both',
    orientation: 'portrait', colorMood: 'vibrant', layoutArch: 'bento_3d', bgStyle: 'gradient_3d', frameAsset: 'floating_3d', motifAsset: 'stars_burst',
    palette: { bg: '#1E1B4B', bg2: '#4338CA', surface: '#FFFFFF', ink: '#1E1B4B', titleInk: '#3730A3', muted: '#475569', accent: '#F97316', accent2: '#06B6D4', border: '#A5B4FC', badgeBg: '#EA580C', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Cairo', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['عصري', '3D', 'ثلاثي الأبعاد'], version: '1.0'
  },
  {
    id: 'tpl_38', slug: 'modern_gradients', name: 'الألوان المتدرجة', group: 'modern', cardMode: 'both',
    orientation: 'square', colorMood: 'vibrant', layoutArch: 'pastel_ribbons', bgStyle: 'gradient_3d', frameAsset: 'floating_3d', motifAsset: 'medal_ribbon',
    palette: { bg: '#0F766E', bg2: '#2563EB', surface: '#FFFFFF', ink: '#0F172A', titleInk: '#0F766E', muted: '#475569', accent: '#2563EB', accent2: '#14B8A6', border: '#5EEAD4', badgeBg: '#0F766E', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Cairo', fontBody: 'Tajawal', defaultSize: 'square_1_1', supportedSizes: ALL_SIZES, keywords: ['متدرج', 'تدرجات', 'ملون'], version: '1.0'
  },
  {
    id: 'tpl_39', slug: 'modern_geometric', name: 'الأشكال الهندسية', group: 'modern', cardMode: 'both',
    orientation: 'portrait', colorMood: 'vibrant', layoutArch: 'swiss_exec', bgStyle: 'geometric_pop', frameAsset: 'tech_corners', motifAsset: 'hero_badge',
    palette: { bg: '#FFF7ED', bg2: '#FFEDD5', surface: '#FFFFFF', ink: '#1C1917', titleInk: '#C2410C', muted: '#57534E', accent: '#EA580C', accent2: '#0D9488', border: '#FDBA74', badgeBg: '#C2410C', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Cairo', fontBody: 'IBM Plex Sans Arabic', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['هندسي', 'أشكال', 'حديث'], version: '1.0'
  },
  {
    id: 'tpl_40', slug: 'modern_cartoon', name: 'التصميم الكرتوني', group: 'modern', cardMode: 'both',
    orientation: 'square', colorMood: 'vibrant', layoutArch: 'hero_shield', bgStyle: 'cartoon_playful', frameAsset: 'ribbon_pastel', motifAsset: 'stars_burst',
    palette: { bg: '#FEF08A', bg2: '#BAE6FD', surface: '#FFFFFF', ink: '#1E293B', titleInk: '#D97706', muted: '#475569', accent: '#0284C7', accent2: '#F59E0B', border: '#FACC15', badgeBg: '#0284C7', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Tajawal', fontBody: 'Tajawal', defaultSize: 'square_1_1', supportedSizes: ALL_SIZES, keywords: ['كرتوني', 'أطفال', 'مبهج'], version: '1.0'
  },
  {
    id: 'tpl_41', slug: 'modern_vibrant_colors', name: 'الألوان الحيوية', group: 'modern', cardMode: 'both',
    orientation: 'portrait', colorMood: 'vibrant', layoutArch: 'bento_3d', bgStyle: 'geometric_pop', frameAsset: 'floating_3d', motifAsset: 'trophy_gold',
    palette: { bg: '#FDF4FF', bg2: '#ECFEFF', surface: '#FFFFFF', ink: '#1E1B4B', titleInk: '#7E22CE', muted: '#475569', accent: '#06B6D4', accent2: '#A855F7', border: '#E879F9', badgeBg: '#7E22CE', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Cairo', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['حيوية', 'ملون', 'نشيط'], version: '1.0'
  },
  {
    id: 'tpl_42', slug: 'modern_minimal_clean', name: 'التصميم العصري البسيط', group: 'modern', cardMode: 'both',
    orientation: 'portrait', colorMood: 'ivory', layoutArch: 'swiss_exec', bgStyle: 'clean_edu_grid', frameAsset: 'minimal_hairline', motifAsset: 'none',
    palette: { bg: '#F8FAFC', bg2: '#F1F5F9', surface: '#FFFFFF', ink: '#0F172A', titleInk: '#0F172A', muted: '#64748B', accent: '#059669', accent2: '#2563EB', border: '#E2E8F0', badgeBg: '#059669', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'IBM Plex Sans Arabic', fontBody: 'IBM Plex Sans Arabic', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['عصري', 'بسيط', 'نظيف'], version: '1.0'
  },

  // ================= GROUP G: القوالب التعليمية (8) =================
  {
    id: 'tpl_43', slug: 'edu_qa_card', name: 'السؤال والجواب', group: 'educational', cardMode: 'flashcard',
    orientation: 'landscape', colorMood: 'blue', layoutArch: 'flash_split', bgStyle: 'clean_edu_grid', frameAsset: 'edu_card_frame', motifAsset: 'book_qa',
    palette: { bg: '#EFF6FF', bg2: '#DBEAFE', surface: '#FFFFFF', ink: '#0F172A', titleInk: '#1D4ED8', muted: '#475569', accent: '#2563EB', accent2: '#059669', border: '#93C5FD', badgeBg: '#1D4ED8', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Cairo', fontBody: 'Cairo', defaultSize: 'flash_std', supportedSizes: ALL_SIZES, keywords: ['سؤال', 'جواب', 'تعليمي', 'مراجعة'], version: '1.0'
  },
  {
    id: 'tpl_44', slug: 'edu_term_definition', name: 'المصطلح والتعريف', group: 'educational', cardMode: 'flashcard',
    orientation: 'landscape', colorMood: 'ivory', layoutArch: 'swiss_exec', bgStyle: 'ivory_academic', frameAsset: 'edu_card_frame', motifAsset: 'qalam_scroll',
    palette: { bg: '#FFFBEB', bg2: '#FEF3C7', surface: '#FFFFFF', ink: '#1C1917', titleInk: '#92400E', muted: '#57534E', accent: '#D97706', accent2: '#0F766E', border: '#FCD34D', badgeBg: '#92400E', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Amiri', fontBody: 'IBM Plex Sans Arabic', defaultSize: 'flash_std', supportedSizes: ALL_SIZES, keywords: ['مصطلح', 'تعريف', 'مفردات'], version: '1.0'
  },
  {
    id: 'tpl_45', slug: 'edu_illustrated_cards', name: 'البطاقات التعليمية المصورة', group: 'educational', cardMode: 'flashcard',
    orientation: 'portrait', colorMood: 'vibrant', layoutArch: 'bento_3d', bgStyle: 'cartoon_playful', frameAsset: 'floating_3d', motifAsset: 'book_qa',
    palette: { bg: '#F0FDF4', bg2: '#DCFCE7', surface: '#FFFFFF', ink: '#14532D', titleInk: '#15803D', muted: '#3F6258', accent: '#16A34A', accent2: '#0284C7', border: '#86EFAC', badgeBg: '#15803D', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Cairo', fontBody: 'Tajawal', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['مصورة', 'صورة', 'توضيحي'], version: '1.0'
  },
  {
    id: 'tpl_46', slug: 'edu_multiple_choice', name: 'الاختيار من متعدد', group: 'educational', cardMode: 'flashcard',
    orientation: 'portrait', colorMood: 'blue', layoutArch: 'flash_split', bgStyle: 'clean_edu_grid', frameAsset: 'edu_card_frame', motifAsset: 'check_quiz',
    palette: { bg: '#F5F3FF', bg2: '#EDE9FE', surface: '#FFFFFF', ink: '#1E1B4B', titleInk: '#5B21B6', muted: '#475569', accent: '#7C3AED', accent2: '#059669', border: '#C4B5FD', badgeBg: '#5B21B6', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Cairo', fontBody: 'Cairo', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['اختيار', 'متعدد', 'اختبار'], version: '1.0'
  },
  {
    id: 'tpl_47', slug: 'edu_true_false', name: 'صح أم خطأ', group: 'educational', cardMode: 'flashcard',
    orientation: 'landscape', colorMood: 'vibrant', layoutArch: 'flash_split', bgStyle: 'geometric_pop', frameAsset: 'edu_card_frame', motifAsset: 'check_quiz',
    palette: { bg: '#ECFEFF', bg2: '#CFFAFE', surface: '#FFFFFF', ink: '#0F172A', titleInk: '#0E7490', muted: '#475569', accent: '#059669', accent2: '#DC2626', border: '#67E8F9', badgeBg: '#0E7490', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Cairo', fontBody: 'Cairo', defaultSize: 'flash_std', supportedSizes: ALL_SIZES, keywords: ['صح', 'خطأ', 'صواب'], version: '1.0'
  },
  {
    id: 'tpl_48', slug: 'edu_memorize_review', name: 'بطاقات الحفظ والمراجعة', group: 'educational', cardMode: 'flashcard',
    orientation: 'square', colorMood: 'gold', layoutArch: 'andalus_mihrab', bgStyle: 'ivory_academic', frameAsset: 'arabesque_arch', motifAsset: 'book_qa',
    palette: { bg: '#F7F3E8', bg2: '#EBE2CE', surface: '#FFFFFF', ink: '#1F2937', titleInk: '#0F766E', muted: '#57534E', accent: '#0F766E', accent2: '#B48332', border: '#99F6E4', badgeBg: '#0F766E', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Amiri', fontBody: 'Cairo', defaultSize: 'square_1_1', supportedSizes: ALL_SIZES, keywords: ['حفظ', 'مراجعة', 'تكرار'], version: '1.0'
  },
  {
    id: 'tpl_49', slug: 'edu_concepts_steps', name: 'بطاقات المفاهيم والخطوات', group: 'educational', cardMode: 'flashcard',
    orientation: 'portrait', colorMood: 'blue', layoutArch: 'bento_3d', bgStyle: 'clean_edu_grid', frameAsset: 'edu_card_frame', motifAsset: 'brain_steps',
    palette: { bg: '#F0F9FF', bg2: '#E0F2FE', surface: '#FFFFFF', ink: '#0C4A6E', titleInk: '#0369A1', muted: '#475569', accent: '#0284C7', accent2: '#D97706', border: '#7DD3FC', badgeBg: '#0369A1', badgeInk: '#FFFFFF', dark: false },
    fontTitle: 'Cairo', fontBody: 'IBM Plex Sans Arabic', defaultSize: 'digital_4_5', supportedSizes: ALL_SIZES, keywords: ['مفاهيم', 'خطوات', 'مراحل'], version: '1.0'
  },
  {
    id: 'tpl_50', slug: 'edu_exam_assessment', name: 'بطاقات الاختبار والتقييم', group: 'educational', cardMode: 'flashcard',
    orientation: 'landscape', colorMood: 'dark', layoutArch: 'swiss_exec', bgStyle: 'navy_silver', frameAsset: 'tech_corners', motifAsset: 'check_quiz',
    palette: { bg: '#0F172A', bg2: '#1E293B', surface: '#1E293B', ink: '#F8FAFC', titleInk: '#38BDF8', muted: '#CBD5E1', accent: '#38BDF8', accent2: '#10B981', border: '#475569', badgeBg: '#38BDF8', badgeInk: '#0F172A', dark: true },
    fontTitle: 'IBM Plex Sans Arabic', fontBody: 'Cairo', defaultSize: 'flash_std', supportedSizes: ALL_SIZES, keywords: ['اختبار', 'تقييم', 'قياس'], version: '1.0'
  }
];

export const DEFAULT_STUDIO_GRADE_THRESHOLDS: StudioGradeThreshold[] = [
  { minPct: 95, label: 'ممتاز جداً',             tier: 'top' },
  { minPct: 90, label: 'ممتاز',                  tier: 'excellent' },
  { minPct: 80, label: 'جيد جداً',               tier: 'vgood' },
  { minPct: 70, label: 'جيد',                    tier: 'good' },
  { minPct: 60, label: 'مقبول',                  tier: 'pass' },
  { minPct: 0,  label: 'يحتاج إلى متابعة وتشجيع', tier: 'support' }
];

export const LOCAL_ENCOURAGEMENT_LIBRARY: Record<StudioGradeThreshold['tier'], string[]> = {
  top: [
    'أداء استثنائي يبعث على الفخر، واصل التألق والإبداع!',
    'تستحق هذا التميز بجدارة، همتك العالية تصنع النجاح!',
    'قمة الإتقان والاجتهاد، بارك الله في علمك وجهدك!'
  ],
  excellent: [
    'تفوق رائع وخطوة واثقة نحو القمة، أحسنت!',
    'نتيجة ممتازة تعكس مثابرتك وحرصك على التعلم!',
    'عمل متقن ومميز، استمر على هذا المستوى الرائع!'
  ],
  vgood: [
    'أداء جيد جداً وتقدم ملموس، القمة قريبة منك!',
    'جهد مشكور ونتيجة مشرّفة، واصل التطور بثقة!',
    'أنت تسير في الاتجاه الصحيح بخطوات ثابتة!'
  ],
  good: [
    'نتيجة جيدة وبداية قوية لمزيد من التميز!',
    'أحسنت في محاولتك، ومع قليل من المراجعة ستصل للأعلى!',
    'لديك قدرات رائعة، واصل التدريب وستبهرنا في القادم!'
  ],
  pass: [
    'خطوة جيدة على طريق التعلم، والقادم أجمل بالمثابرة!',
    'كل اختبار فرصة جديدة للتطور، ثق بقدراتك واستمر!',
    'أنجزت الاختبار بنجاح، ومع التركيز القادم سترتفع نتيجتك!'
  ],
  support: [
    'التعلم رحلة جميلة من المحاولات، ونحن نؤمن بقدرتك على التقدم!',
    'كل خطوة تحاول فيها تقرّبك من الفهم والإتقان، لا تتوقف!',
    'اليوم نتعلم من أخطائنا، وغداً نحتفل بتحسنك وتقدمك!'
  ]
};

/**
 * Deterministic Safe Grade & Percentage Calculator (handles 0 max, negative, over-max, NaN!).
 */
export function computeSafeAwardGrade(
  rawScore: unknown,
  rawMax: unknown,
  thresholds: StudioGradeThreshold[] = DEFAULT_STUDIO_GRADE_THRESHOLDS
): {
  score: number;
  maxScore: number;
  percentage: number;
  gradeLabel: string;
  tier: StudioGradeThreshold['tier'];
  warnings: string[];
} {
  const warnings: string[] = [];
  let score = Number(rawScore);
  let maxScore = Number(rawMax);

  if (!Number.isFinite(score)) {
    score = 0;
    warnings.push('الدرجة فارغة أو غير رقمية — تم ضبطها إلى 0.');
  }
  if (!Number.isFinite(maxScore) || maxScore <= 0) {
    maxScore = 100;
    warnings.push('الدرجة النهائية يجب أن تكون أكبر من صفر — تم منع القسمة على صفر.');
  }
  if (score < 0) {
    score = 0;
    warnings.push('الدرجة السالبة غير مسموحة — تم تصحيحها إلى 0.');
  }
  if (score > maxScore) {
    warnings.push('تنبيه: الدرجة المدخلة (' + score + ') أكبر من النهاية (' + maxScore + ') — تم ضبط النسبة عند 100%.');
  }

  const percentage = Math.max(0, Math.min(100, Math.round((score / maxScore) * 100)));
  const sorted = (thresholds.length ? thresholds : DEFAULT_STUDIO_GRADE_THRESHOLDS)
    .slice()
    .sort((a, b) => b.minPct - a.minPct);
  const matched = sorted.find((t) => percentage >= t.minPct) || sorted[sorted.length - 1];

  return {
    score: Number(score.toFixed(2)),
    maxScore: Number(maxScore.toFixed(2)),
    percentage,
    gradeLabel: matched.label,
    tier: matched.tier,
    warnings
  };
}

export function pickLocalEncouragementPhrase(
  tier: StudioGradeThreshold['tier'],
  seedText = ''
): string {
  const pool = LOCAL_ENCOURAGEMENT_LIBRARY[tier] || LOCAL_ENCOURAGEMENT_LIBRARY.good;
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
  return pool[hash % pool.length];
}

export function computeHexContrastRatio(fgHex: string, bgHex: string): number {
  const parse = (h: string): [number, number, number] => {
    const c = String(h || '#000000').replace('#', '');
    const full = c.length === 3 ? c.split('').map((x) => x + x).join('') : c.padEnd(6, '0').slice(0, 6);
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

export function createDefaultStudioLayers(): StudioLayerTransform[] {
  return [
    { key: 'frame',         label: 'الإطار والحدود',       visible: true,  locked: false, x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, zIndex: 2 },
    { key: 'ornaments',     label: 'الزخارف والأركان',     visible: true,  locked: false, x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, zIndex: 3 },
    { key: 'header',        label: 'الترويسة والمدرسة',    visible: true,  locked: false, x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, align: 'center', zIndex: 4 },
    { key: 'motif',         label: 'الشارة / الكأس / الرمز',visible: true,  locked: false, x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, zIndex: 5 },
    { key: 'image',         label: 'الصورة المرفقة',       visible: true,  locked: false, x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, zIndex: 5 },
    { key: 'title',         label: 'العنوان الرئيسي',      visible: true,  locked: false, x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, align: 'center', zIndex: 6 },
    { key: 'subtitle',      label: 'العنوان الفرعي',       visible: true,  locked: false, x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, align: 'center', zIndex: 6 },
    { key: 'primary_name',  label: 'اسم الطالب / السؤال',  visible: true,  locked: false, x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, align: 'center', zIndex: 7 },
    { key: 'score_or_body', label: 'الدرجة / الإجابة',     visible: true,  locked: false, x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, align: 'center', zIndex: 8 },
    { key: 'encouragement', label: 'العبارة / الشرح',      visible: true,  locked: false, x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, align: 'center', zIndex: 8 },
    { key: 'footer',        label: 'التذييل والتوقيع',     visible: true,  locked: false, x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, align: 'center', zIndex: 9 }
  ];
}

export function getEnterpriseTemplateById(id: string): EnterpriseTemplate50 {
  return ENTERPRISE_TEMPLATES_50.find((t) => t.id === id) || ENTERPRISE_TEMPLATES_50[0];
}

export function resolveStudioCanvasDims(sizeId: StudioSizeId, customW = 1080, customH = 1350): { W: number; H: number } {
  if (sizeId === 'custom') {
    return {
      W: Math.max(480, Math.min(2400, Math.round(Number(customW) || 1080))),
      H: Math.max(480, Math.min(2400, Math.round(Number(customH) || 1350)))
    };
  }
  const s = STUDIO_SIZES_10.find((x) => x.id === sizeId) || STUDIO_SIZES_10[0];
  return { W: s.W, H: s.H };
}
