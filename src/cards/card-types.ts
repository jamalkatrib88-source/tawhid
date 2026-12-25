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
