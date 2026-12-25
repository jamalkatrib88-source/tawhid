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
