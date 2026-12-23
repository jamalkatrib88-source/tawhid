export type CardFormat = 'summary' | 'concept' | 'compare' | 'steps' | 'quote';

export type CardThemeId =
  | 'swiss_ivory'
  | 'obsidian_gold'
  | 'emerald_andalus'
  | 'cobalt_apple'
  | 'crimson_gold'
  | 'kids_sunshine'
  | 'slate_chalk'
  | 'royal_night';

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
}

export interface EduCardDeck {
  id: string;
  title: string;
  subject: string;
  format: CardFormat;
  theme: CardThemeId;
  ratio: CardRatio;
  font: string;
  fontScale: number;
  signMode: CardSignMode;
  heroStyle: CardHeroStyle;
  slides: EduCardSlide[];
  savedAt?: string;
}

export interface CardThemeMeta {
  id: CardThemeId;
  name: string;
  swatch: string;
  dark: boolean;
}

export const CARD_THEMES: CardThemeMeta[] = [
  { id: 'swiss_ivory',     name: 'السويسري النقي',    swatch: 'linear-gradient(135deg,#FDFBF7 50%,#C81E1E 50%)', dark: false },
  { id: 'obsidian_gold',   name: 'أوبسيديان والذهب',  swatch: 'linear-gradient(135deg,#0B101E 50%,#F5C451 50%)', dark: true },
  { id: 'emerald_andalus', name: 'الزمرد الأندلسي',   swatch: 'linear-gradient(135deg,#064E3B 50%,#EAB308 50%)', dark: false },
  { id: 'cobalt_apple',    name: 'أبل Bento العصري',   swatch: 'linear-gradient(135deg,#F4F7FB 50%,#1D4ED8 50%)', dark: false },
  { id: 'crimson_gold',    name: 'القرمزي والذهب',    swatch: 'linear-gradient(135deg,#991B1B 50%,#F59E0B 50%)', dark: false },
  { id: 'kids_sunshine',   name: 'عالم البراعم',       swatch: 'linear-gradient(135deg,#FFFBEB 50%,#F97316 50%)', dark: false },
  { id: 'slate_chalk',     name: 'السبورة الحديثة',    swatch: 'linear-gradient(135deg,#142422 50%,#FDE047 50%)', dark: true },
  { id: 'royal_night',     name: 'ليالي المعرفة',      swatch: 'linear-gradient(135deg,#0D1229 50%,#38BDF8 50%)', dark: true }
];

export const CARD_FORMATS: Array<{ id: CardFormat; name: string; icon: string }> = [
  { id: 'summary', name: 'ملخص درس',     icon: '🧩' },
  { id: 'concept', name: 'قاعدة ومفهوم',  icon: '💡' },
  { id: 'compare', name: 'مقارنة VS',     icon: '⚖️' },
  { id: 'steps',   name: 'خطوات ومسار',   icon: '🪜' },
  { id: 'quote',   name: 'حكمة أو آية',   icon: '✨' }
];

export const CARD_AI_STYLES: Array<{ id: string; name: string; prompt: string }> = [
  {
    id: 'glass_3d',
    name: 'زجاج أبل 3D عصري',
    prompt: 'Ultra-clean Apple Keynote minimalist 3D glass and anodized matte studio illustration, luminous soft rim lighting, crisp architectural clarity'
  },
  {
    id: 'papercut',
    name: 'ديوراما ورقية مضيئة',
    prompt: 'Artisanal multi-layered 3D paper-cut lightbox diorama, warm golden backlit depth, crisp soft shadows, vibrant warm educational palette'
  },
  {
    id: 'gold_sculpt',
    name: 'نحت ذهبي فاخر',
    prompt: 'Museum-grade sculpted brushed 24k gold and ivory minimalist geometric emblem under soft warm studio spotlight, high-contrast elegance'
  },
  {
    id: 'watercolor',
    name: 'ألوان مائية مشرقة',
    prompt: 'Luminous fine-art educational watercolor illustration on crisp textured cotton paper, radiant gold, turquoise and coral strokes, airy clean composition'
  },
  {
    id: 'kids_3d',
    name: 'حكاية براعم دافئة 3D',
    prompt: 'Cheerful Pixar-inspired bright 3D educational miniature scene, sunlit joyful warm colors, friendly clean storybook charm, soft bokeh'
  },
  {
    id: 'editorial',
    name: 'معماري تحريري نقي',
    prompt: 'High-fashion Pentagram Swiss editorial studio photography, sunlit alabaster architectural shadows, refined minimalist symbolic object'
  }
];

export function cardDimsForRatio(ratio: CardRatio): { W: number; H: number } {
  if (ratio === '1:1') return { W: 1080, H: 1080 };
  if (ratio === '9:16') return { W: 1080, H: 1920 };
  if (ratio === '16:9') return { W: 1600, H: 900 };
  return { W: 1080, H: 1350 };
}

export interface CardTypographyConfig {
  headingScale: number;
  bodyScale: number;
  lineHeight: number;
  cardPadding: number;
  showNumbers: boolean;
  showScopeBadge: boolean;
}

export interface CardScopeMeta {
  bookLabel?: string;
  pageRange?: string;
  lineRange?: string;
  anchorRange?: string;
  strictScope?: boolean;
  sourceQuote?: string;
  groundedScore?: number;
}
