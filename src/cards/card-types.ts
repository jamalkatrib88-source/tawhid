export type CardFormat = 'summary' | 'concept' | 'compare' | 'steps' | 'quote' | 'qa' | 'formula' | 'story' | 'mindmap' | 'timeline';

export type CardThemeId =
  | 'swiss_ivory'
  | 'obsidian_gold'
  | 'emerald_andalus'
  | 'cobalt_apple'
  | 'crimson_gold'
  | 'kids_sunshine'
  | 'slate_chalk'
  | 'royal_night'
  | 'royal_marble'
  | 'andalus_mint'
  | 'damascus_blush'
  | 'violet_scholar'
  | 'warm_parchment'
  | 'ocean_science'
  | 'forest_calm'
  | 'sunset_coral';

export type CardRatio = '1:1' | '4:5' | '3:4' | '9:16' | '4:3' | '16:9';
export type CardLayoutMode = 'auto' | 'grid2' | 'bento' | 'stacked';
export type CardArtFrame = 'islamic_arch' | 'organic_wave' | 'floating_3d' | 'royal_gold' | 'editorial';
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
  pureWhitePrint?: boolean;
  frostedCard?: boolean;
  signPos?: 'left' | 'right';
  hideSlideNum?: boolean;
  linkedExamId?: string;
  layoutMode?: CardLayoutMode;
  artFrame?: CardArtFrame;
  textAlign?: 'right' | 'center';
  padScale?: number;
  radiusScale?: number;
  customAccent?: string;
  customBg?: string;
  bgOpacity?: number;
  hybridEditorial?: boolean;
  hybridSceneId?: string;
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
  { id: 'royal_night',     name: 'ليالي المعرفة',      swatch: 'linear-gradient(135deg,#0D1229 50%,#38BDF8 50%)', dark: true },
  { id: 'royal_marble',    name: 'الرخام والذهب',      swatch: 'linear-gradient(135deg,#FAF6EE 50%,#B48332 50%)', dark: false },
  { id: 'andalus_mint',    name: 'نعناع الأندلس',      swatch: 'linear-gradient(135deg,#ECFDF5 50%,#0F766E 50%)', dark: false },
  { id: 'damascus_blush',  name: 'الورد الدمشقي',      swatch: 'linear-gradient(135deg,#FFF1F2 50%,#BE185D 50%)', dark: false },
  { id: 'violet_scholar',  name: 'البنفسجي العلمي',    swatch: 'linear-gradient(135deg,#F5F3FF 50%,#6D28D9 50%)', dark: false },
  { id: 'warm_parchment',  name: 'المخطوطة التراثية',  swatch: 'linear-gradient(135deg,#F5EAD6 50%,#7C2D12 50%)', dark: false },
  { id: 'ocean_science',   name: 'المحيط العلمي',      swatch: 'linear-gradient(135deg,#ECFEFF 50%,#0284C7 50%)', dark: false },
  { id: 'forest_calm',     name: 'الغابة الهادئة',     swatch: 'linear-gradient(135deg,#F7FEE7 50%,#15803D 50%)', dark: false },
  { id: 'sunset_coral',    name: 'غروب المرجان',       swatch: 'linear-gradient(135deg,#FFF7ED 50%,#EA580C 50%)', dark: false }
];

export const CARD_FORMATS: Array<{ id: CardFormat; name: string; icon: string }> = [
  { id: 'summary', name: 'ملخص درس',     icon: '🧩' },
  { id: 'concept', name: 'قاعدة ومفهوم',  icon: '💡' },
  { id: 'compare', name: 'مقارنة VS',     icon: '⚖️' },
  { id: 'steps',   name: 'خطوات ومسار',   icon: '🪜' },
  { id: 'quote',   name: 'حكمة أو آية',   icon: '✨' },
  { id: 'qa',      name: 'سؤال وجواب',    icon: '❓' },
  { id: 'formula', name: 'قانون ومثال',   icon: '📐' },
  { id: 'story',   name: 'براعم مصوّرة',  icon: '🌟' },
  { id: 'mindmap', name: 'خريطة ذهنية',   icon: '🗺️' },
  { id: 'timeline', name: 'خط زمني',       icon: '⏳' }
];

export const CARD_AI_STYLES: Array<{ id: string; name: string; prompt: string }> = [
  {
    id: 'islamic_arabesque',
    name: 'زخرفة إسلامية أندلسية 3D',
    prompt: 'Museum-grade Islamic geometric arabesque 3D relief, carved warm ivory arch, subtle 24k gold lantern glow, open book on wooden stand, serene architectural shadows, zero living beings'
  },
  {
    id: 'glass_3d',
    name: 'زجاجي 3D عصري نقي',
    prompt: 'Ultra-clean minimalist 3D frosted glass and anodized matte studio geometric illustration, luminous soft rim lighting, crisp architectural clarity, zero living beings'
  },
  {
    id: 'papercut',
    name: 'ديوراما ورقية مضيئة',
    prompt: 'Artisanal multi-layered 3D paper-cut lightbox diorama with mosque domes, crescent, lanterns, and open books, warm golden backlit depth, zero living beings'
  },
  {
    id: 'gold_sculpt',
    name: 'نحت ذهبي فاخر',
    prompt: 'Museum-grade sculpted brushed 24k gold and ivory minimalist Islamic geometric emblem under soft warm studio spotlight, high-contrast elegance, zero living beings'
  },
  {
    id: 'watercolor',
    name: 'ألوان مائية مشرقة',
    prompt: 'Luminous fine-art educational watercolor illustration on crisp textured cotton paper, radiant gold, emerald and warm cream botanical motifs, airy clean composition, zero living beings'
  },
  {
    id: 'kids_3d',
    name: 'براعم التوحيد الدافئة 3D',
    prompt: 'Cheerful sunlit 3D educational miniature scene with open colorful books, golden stars, crescent, and geometric building blocks, warm joyful colors, soft bokeh, strictly zero characters or animals'
  },
  {
    id: 'editorial',
    name: 'معماري تحريري نقي',
    prompt: 'Minimalist Swiss architectural studio photography, sunlit alabaster arches and shadows, refined symbolic educational objects, zero living beings'
  }
];

export function cardDimsForRatio(ratio: CardRatio): { W: number; H: number } {
  if (ratio === '1:1') return { W: 1080, H: 1080 };
  if (ratio === '3:4') return { W: 1080, H: 1440 };
  if (ratio === '4:3') return { W: 1440, H: 1080 };
  if (ratio === '9:16') return { W: 1080, H: 1920 };
  if (ratio === '16:9') return { W: 1600, H: 900 };
  return { W: 1080, H: 1350 };
}

export interface SubjectCardTemplate {
  id: string;
  label: string;
  subject: string;
  format: CardFormat;
  theme: CardThemeId;
  ratio: CardRatio;
  slide: EduCardSlide;
}

export const SUBJECT_CARD_TEMPLATES: SubjectCardTemplate[] = [
  {
    id: 'hadith',
    label: '📖 حديث شريف',
    subject: 'الحديث الشريف',
    format: 'quote',
    theme: 'emerald_andalus',
    ratio: '1:1',
    slide: {
      badge: 'الحديث الشريف وفوائده',
      heading: 'إنّما الأعمالُ *بالنيّات*',
      subtitle: 'عن عمر بن الخطاب رضي الله عنه قال: سمعتُ رسول الله ﷺ يقول: «إنما الأعمال بالنيات...» [متفق عليه]',
      items: [
        { title: 'المعنى الإجمالي', text: 'صحة العمل وقبوله عند الله مرتبطان بإخلاص *النيّة*.' },
        { title: 'فائدة عملية', text: 'استحضار النيّة يحوّل العادات اليومية إلى *عبادات مأجورة*.' },
        { title: 'تطبيق للطالب', text: 'انْوِ بطلب العلم رضا الله ونفع الأمة.' }
      ],
      takeaway: 'أصلِح نيّتك قبل كل عمل؛ فالنيّة الصالحة تُضاعف الأجر.'
    }
  },
  {
    id: 'grammar',
    label: '📐 قاعدة نحوية',
    subject: 'قواعد اللغة العربية',
    format: 'formula',
    theme: 'cobalt_apple',
    ratio: '3:4',
    slide: {
      badge: 'القاعدة النحوية الميسّرة',
      heading: 'الفاعلُ *مرفوعٌ* دائماً',
      subtitle: 'اسمٌ يدلّ على من قام بالفعل أو اتّصف به',
      items: [
        { title: 'القاعدة الذهبية', text: 'اسأل عن الفاعل بـ *«مَنْ؟»* قبل الفعل لتحدّده فوراً.' },
        { title: 'مثال وإعراب', text: 'كتبَ *الطالبُ* الدرسَ ← الطالبُ: فاعل مرفوع وعلامة رفعه الضمة.' },
        { title: 'علامات الرفع', text: 'الضمة للمفرد، الألف للمثنّى، والواو لجمع المذكّر السالم.' }
      ],
      takeaway: 'ابحث عن الفعل أولاً ثم اسأل «مَن الذي فعل؟» تجد الفاعل بدقة.'
    }
  },
  {
    id: 'fiqh_compare',
    label: '⚖️ مقارنة فقهية',
    subject: 'الفقه الإسلامي',
    format: 'compare',
    theme: 'warm_parchment',
    ratio: '4:5',
    slide: {
      badge: 'مقارنة فقهية واضحة',
      heading: 'الفرق بين *الركن* و*الشرط*',
      subtitle: 'تمييز دقيق يساعد الطالب على ضبط أحكام العبادات',
      rightTitle: 'الركن (داخل العبادة)',
      leftTitle: 'الشرط (قبل العبادة)',
      items: [
        { title: 'موضعه', text: 'جزء أساسي داخل ماهية العبادة نفسها.' },
        { title: 'أثر تركه', text: 'تبطل العبادة بتركه ولا تُجبر.' },
        { title: 'مثال', text: 'الركوع والسجود وقراءة الفاتحة في الصلاة.' },
        { title: 'موضعه', text: 'أمر خارج عن ماهية العبادة يسبقها ويستمر فيها.' },
        { title: 'أثر تركه', text: 'لا تصح العبادة بدونه مع القدرة.' },
        { title: 'مثال', text: 'الوضوء، استقبال القبلة، ودخول الوقت.' }
      ],
      takeaway: 'الشرط يسبق العبادة ويمهّد لها، والركن يقوم في صلبها.'
    }
  },
  {
    id: 'seerah_timeline',
    label: '⏳ خط زمني للسيرة',
    subject: 'السيرة النبوية',
    format: 'timeline',
    theme: 'royal_marble',
    ratio: '3:4',
    slide: {
      badge: 'محطات مضيئة في السيرة',
      heading: 'أبرز محطات *العهد المكي والمدني*',
      subtitle: 'تسلسل زمني واضح لربط الأحداث التاريخية',
      items: [
        { title: 'البعثة النبوية', text: 'نزول الوحي في غار حراء وبدء الدعوة إلى التوحيد.' },
        { title: 'الهجرة إلى المدينة', text: 'بناء المسجد النبوي والمؤاخاة بين المهاجرين والأنصار.' },
        { title: 'غزوة بدر الكبرى', text: 'أول نصر فاصل في السنة الثانية للهجرة.' },
        { title: 'فتح مكة المكرمة', text: 'دخول مكة بالتواضع والعفو العام في السنة الثامنة للهجرة.' }
      ],
      takeaway: 'ترتيب الأحداث زمنياً يرسّخ فهم السيرة النبوية وحِكمها.'
    }
  },
  {
    id: 'math_problem',
    label: '🧮 مسألة رياضية',
    subject: 'الرياضيات',
    format: 'steps',
    theme: 'ocean_science',
    ratio: '4:5',
    slide: {
      badge: 'خطوات حل المسألة',
      heading: 'حساب *النسبة المئوية* بسهولة',
      subtitle: 'مثال محلول: حصل طالب على 18 من 20؛ كم نسبته المئوية؟',
      items: [
        { title: '1. اكتب الكسر', text: 'الجزء ÷ الكل = 18 ÷ 20.' },
        { title: '2. بسّط أو اضرب بـ 100', text: '(18 × 100) ÷ 20 = 1800 ÷ 20.' },
        { title: '3. الناتج النهائي', text: 'النسبة المئوية = *90%* (تقدير ممتاز).' }
      ],
      takeaway: 'دائماً: النسبة المئوية = (الجزء ÷ الكل) × 100.'
    }
  },
  {
    id: 'concept_map',
    label: '🗺️ خريطة مفاهيم',
    subject: 'أصول الدين',
    format: 'mindmap',
    theme: 'andalus_mint',
    ratio: '1:1',
    slide: {
      badge: 'خريطة ذهنية شاملة',
      heading: 'شروط *لا إله إلا الله*',
      subtitle: 'نظرة بصرية جامعة لأهم الشروط في بطاقة واحدة',
      items: [
        { title: 'العلم واليقين', text: 'معرفة معناها المنافي للجهل والشك.' },
        { title: 'القبول والانقياد', text: 'قبولها بالقلب والعمل بمقتضاها.' },
        { title: 'الصدق والإخلاص', text: 'تصفية العمل لله وحده بلا رياء.' },
        { title: 'المحبة', text: 'محبة الله ورسوله وأهل التوحيد.' }
      ],
      takeaway: 'لا إله إلا الله مفتاح الجنة، وأسنان المفتاح هي شروطها!'
    }
  }
,
  {
    id: 'tajweed',
    label: '🎙️ أحكام التجويد',
    subject: 'التلاوة والتجويد',
    format: 'concept',
    theme: 'forest_calm',
    ratio: '3:4',
    slide: {
      badge: 'أحكام النون الساكنة والتنوين',
      heading: 'حكم *الإظهار الحلقي*',
      subtitle: 'إخراج الحرف من مخرجه من غير غنّة زائدة إذا تلاه أحد حروف الحلق الستة',
      items: [
        { title: 'حروف الإظهار الستة', text: 'الهمزة، الهاء، العين، الحاء، الغين، الخاء (*أخي هاك علماً حازه غير خاسر*).' },
        { title: 'مثال مع النون', text: '﴿مِنْ خَوْفٍ﴾ — ﴿يَنْهَوْنَ﴾.' },
        { title: 'مثال مع التنوين', text: '﴿عَلِيمٌ حَكِيمٌ﴾ — ﴿سَمِيعٌ عَلِيمٌ﴾.' }
      ],
      takeaway: 'اضبط مخرج النون بوضوح تام دون غنّة زائدة عند حروف الحلق.'
    }
  },
  {
    id: 'irab',
    label: '✍️ الإعراب الميسّر',
    subject: 'النحو والإعراب',
    format: 'steps',
    theme: 'royal_night',
    ratio: '4:5',
    slide: {
      badge: 'تطبيق إعرابي خطوة بخطوة',
      heading: 'كيف تُعرب *الجملة الفعلية* بدقة؟',
      subtitle: 'المثال: «قرأَ الطالبُ الكتابَ صباحاً»',
      items: [
        { title: '1. حدّد الفعل وزمنه', text: 'قرأَ: فعل ماضٍ مبني على *الفتح* الظاهر.' },
        { title: '2. اسأل: مَن الذي فعل؟', text: 'الطالبُ: فاعل مرفوع وعلامة رفعه *الضمة*.' },
        { title: '3. اسأل: ماذا فعل؟', text: 'الكتابَ: مفعول به منصوب وعلامة نصبه *الفتحة*.' },
        { title: '4. اسأل: متى فعل؟', text: 'صباحاً: مفعول فيه ظرف زمان منصوب بالفتحة.' }
      ],
      takeaway: 'مفاتيح الإعراب السريعة: مَن = فاعل، ماذا = مفعول به، متى/أين = ظرف.'
    }
  },
  {
    id: 'surah_map',
    label: '📜 خريطة سورة',
    subject: 'القرآن الكريم',
    format: 'mindmap',
    theme: 'obsidian_gold',
    ratio: '1:1',
    slide: {
      badge: 'تدبّر وخريطة السورة',
      heading: 'خريطة *سورة الفاتحة*',
      subtitle: 'أعظم سورة في القرآن الكريم — 7 آيات تجمع أصول التوحيد والهداية',
      items: [
        { title: 'الثناء والحمد', text: 'الحمد لله رب العالمين الرحمن الرحيم مالك يوم الدين.' },
        { title: 'إفراد العبادة', text: '﴿إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ﴾ — قمة الإخلاص.' },
        { title: 'دعاء الهداية', text: 'طلب الصراط المستقيم: طريق الأنبياء والصالحين.' },
        { title: 'التحذير من الانحراف', text: 'تجنّب طريق العلم بلا عمل، والعمل بلا علم.' }
      ],
      takeaway: 'الفاتحة حوار يومي بين العبد وربّه؛ استشعر معانيها في كل ركعة.'
    }
  },
  {
    id: 'science_exp',
    label: '🔬 تجربة علمية',
    subject: 'العلوم',
    format: 'steps',
    theme: 'ocean_science',
    ratio: '3:4',
    slide: {
      badge: 'المنهج العلمي التطبيقي',
      heading: 'دورة *الماء* في الطبيعة',
      subtitle: 'كيف ينتقل الماء بين البحار والسماء والأرض بشكل مستمر؟',
      items: [
        { title: 'التبخّر', text: 'تسخّن الشمس ماء البحار فيتحوّل إلى *بخار ماء* يصعد للأعلى.' },
        { title: 'التكاثف', text: 'يبرد البخار في طبقات الجو العليا فيشكّل *الغيوم*.' },
        { title: 'الهطول', text: 'تثقل قطرات الماء فتسقط مطراً أو ثلجاً يروي الأرض.' }
      ],
      takeaway: 'التبخّر ← التكاثف ← الهطول: دورة ربّانية تحفظ الحياة على الأرض.'
    }
  },
  {
    id: 'spelling_rule',
    label: '✏️ قاعدة إملائية',
    subject: 'الإملاء العربي',
    format: 'compare',
    theme: 'swiss_ivory',
    ratio: '4:5',
    slide: {
      badge: 'وداعاً للأخطاء الإملائية',
      heading: 'الفرق بين *التاء المربوطة* و*الهاء*',
      subtitle: 'اختبار عملي سريع في 5 ثوانٍ فقط',
      rightTitle: 'التاء المربوطة (ة)',
      leftTitle: 'الهاء الأصلية (ه)',
      items: [
        { title: 'عند الوقف', text: 'تُنطق هاءً (مدرسه).' },
        { title: 'عند التحريك/الوصل', text: 'تُنطق *تاءً* واضحة (مدرسةُ التوحيد).' },
        { title: 'أمثلة صحيحة', text: 'شجرة، حديقة، قراءة، شهادة.' },
        { title: 'عند الوقف', text: 'تُنطق هاءً (وجه).' },
        { title: 'عند التحريك/الوصل', text: 'تبقى *هاءً* ولا تنقلب تاءً (وجهُ الخير).' },
        { title: 'أمثلة صحيحة', text: 'مياه، منبّه، فقه، إله.' }
      ],
      takeaway: 'نوّن الكلمة أو أضف لها كلمة بعدها: إن نُطقت تاءً فهي (ة) بنقطتين!'
    }
  },
  {
    id: 'announcement',
    label: '📣 إعلان / دعوة',
    subject: 'إعلان مدرسي',
    format: 'story',
    theme: 'crimson_gold',
    ratio: '1:1',
    slide: {
      badge: 'دعوة خاصة • مدرسة التوحيد',
      heading: 'مسابقة *التفوّق والتميّز* الأسبوعية',
      subtitle: 'يسرّ إدارة مدرسة التوحيد دعوتكم للمشاركة الفاعلة والتنافس الشريف',
      items: [
        { title: 'الموعد', text: 'يوم الجمعة الساعة *الثامنة مساءً* عبر بوابة الاختبارات الذكية.' },
        { title: 'الفئات المستهدفة', text: 'جميع المستويات الثلاثة (البراعم، الأشبال، والروّاد).' },
        { title: 'التكريم', text: 'شهادات تقدير فورية ولوحة شرف لأوائل كل مستوى.' }
      ],
      takeaway: 'بادر بالمراجعة الهادئة؛ فالمثابرة تصنع التميّز!'
    }
  }
];

export interface HybridAiScenePreset {
  id: string;
  name: string;
  mood: 'dark' | 'light';
  prompt: string;
}

export const CARD_HYBRID_SCENES: HybridAiScenePreset[] = [
  {
    id: 'emerald_luminous',
    name: '📖 الكتاب المضيء الزمردي (بوستر سينمائي)',
    mood: 'dark',
    prompt: 'Cinematic fine-art poster scene on deep emerald-forest velvet background, a single luminous open book radiating warm golden light beams in the lower-center, subtle floating golden dust motes, wide dark calm upper space and clean lower band reserved for Arabic editorial typography, dramatic chiaroscuro studio lighting'
  },
  {
    id: 'warm_editorial_3d',
    name: '🧱 المجلة التحريرية 3D (إبداعي ناعم)',
    mood: 'light',
    prompt: 'High-end editorial magazine infographic art on warm alabaster textured paper, a sculpted matte terracotta and brushed-gold 3D geometric layered monument positioned gracefully on the left side with soft architectural sunlight shadows, wide clean empty warm-ivory right side reserved for Arabic typography'
  },
  {
    id: 'cinematic_spotlight',
    name: '🏮 الفانوس والنور الدرامي 3D (ليلي فاخر)',
    mood: 'dark',
    prompt: 'Dramatic luxury studio photography on deep midnight-teal and obsidian gradient background, a single sculpted brass Islamic lantern casting warm golden volumetric light rays from the center-left, wide serene dark negative space on top and right reserved for crisp Arabic calligraphy'
  },
  {
    id: 'andalus_relief',
    name: '🕌 النحت الأندلسي المذهّب 3D (فخم دافئ)',
    mood: 'light',
    prompt: 'Museum-grade 3D carved warm cream alabaster Islamic arch and subtle 24k brushed gold geometric arabesque relief concentrated along the outer edges, luminous serene open ivory center reserved for Arabic editorial typography, soft studio rim light'
  }
];
