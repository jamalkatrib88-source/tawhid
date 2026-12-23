export type CardStyleFamily =
  | 'all'
  | 'summary'
  | 'concept'
  | 'compare'
  | 'steps'
  | 'quote'
  | 'mindmap'
  | 'qa'
  | 'formula'
  | 'story'
  | 'editorial';

export type CardOrnament =
  | 'none'
  | 'top_bar'
  | 'double_frame'
  | 'andalus_arch'
  | 'corner_brackets'
  | 'chalk_dash'
  | 'dots_confetti'
  | 'radial_glow'
  | 'editorial_grid'
  | 'ribbon_top';

export type CardElevation = 'flat' | 'soft' | 'deep3d' | 'outline' | 'striped';
export type CardNumStyle = 'square' | 'circle' | 'pill' | 'outline' | 'gold_gem';

export interface CardStyle100 {
  id: string;
  name: string;
  family: Exclude<CardStyleFamily, 'all'>;
  icon: string;
  ornament: CardOrnament;
  radius: number;
  elevation: CardElevation;
  headerAlign: 'right' | 'center';
  numStyle: CardNumStyle;
  gridMode: 'auto' | 'single' | 'double';
}

export const CARD_STYLE_FAMILIES: Array<{ id: CardStyleFamily; name: string; icon: string }> = [
  { id: 'all',       name: 'الكل (100)',  icon: '✨' },
  { id: 'summary',   name: 'ملخص Bento',  icon: '🧩' },
  { id: 'concept',   name: 'قواعد ومفاهيم', icon: '💡' },
  { id: 'compare',   name: 'مقارنات VS',  icon: '⚖️' },
  { id: 'steps',     name: 'خطوات ومسار', icon: '🪜' },
  { id: 'quote',     name: 'حكم وآيات',   icon: '✨' },
  { id: 'mindmap',   name: 'خرائط ذهنية', icon: '🧠' },
  { id: 'qa',        name: 'سؤال وجواب',  icon: '❓' },
  { id: 'formula',   name: 'قوانين وأمثلة', icon: '📐' },
  { id: 'story',     name: 'براعم وقصص',  icon: '🌟' },
  { id: 'editorial', name: 'إنفوغرافيك',  icon: '📰' }
];

export const CARD_STYLES_100: CardStyle100[] = [
  {
    "id": "st_001",
    "name": "ملخص Bento الذكي",
    "family": "summary",
    "icon": "🧩",
    "ornament": "top_bar",
    "radius": 26,
    "elevation": "soft",
    "headerAlign": "right",
    "numStyle": "square",
    "gridMode": "auto"
  },
  {
    "id": "st_002",
    "name": "بطاقات خزفية 3D نافرة",
    "family": "summary",
    "icon": "🧩",
    "ornament": "radial_glow",
    "radius": 28,
    "elevation": "deep3d",
    "headerAlign": "right",
    "numStyle": "gold_gem",
    "gridMode": "auto"
  },
  {
    "id": "st_003",
    "name": "عمود واحد تحريري واسع",
    "family": "summary",
    "icon": "🧩",
    "ornament": "top_bar",
    "radius": 22,
    "elevation": "soft",
    "headerAlign": "right",
    "numStyle": "circle",
    "gridMode": "single"
  },
  {
    "id": "st_004",
    "name": "شبكة مجلّة من عمودين",
    "family": "summary",
    "icon": "🧩",
    "ornament": "editorial_grid",
    "radius": 18,
    "elevation": "outline",
    "headerAlign": "right",
    "numStyle": "pill",
    "gridMode": "double"
  },
  {
    "id": "st_005",
    "name": "إطار أندلسي ملكي",
    "family": "summary",
    "icon": "🧩",
    "ornament": "andalus_arch",
    "radius": 28,
    "elevation": "soft",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "auto"
  },
  {
    "id": "st_006",
    "name": "كبسولات مرقّمة حديثة",
    "family": "summary",
    "icon": "🧩",
    "ornament": "dots_confetti",
    "radius": 32,
    "elevation": "deep3d",
    "headerAlign": "right",
    "numStyle": "circle",
    "gridMode": "auto"
  },
  {
    "id": "st_007",
    "name": "لوحة معمارية مزدوجة",
    "family": "summary",
    "icon": "🧩",
    "ornament": "double_frame",
    "radius": 16,
    "elevation": "outline",
    "headerAlign": "right",
    "numStyle": "square",
    "gridMode": "double"
  },
  {
    "id": "st_008",
    "name": "شريط قمة سويسري",
    "family": "summary",
    "icon": "🧩",
    "ornament": "ribbon_top",
    "radius": 20,
    "elevation": "striped",
    "headerAlign": "right",
    "numStyle": "pill",
    "gridMode": "single"
  },
  {
    "id": "st_009",
    "name": "بطاقات زوايا متحفية",
    "family": "summary",
    "icon": "🧩",
    "ornament": "corner_brackets",
    "radius": 24,
    "elevation": "soft",
    "headerAlign": "center",
    "numStyle": "outline",
    "gridMode": "auto"
  },
  {
    "id": "st_010",
    "name": "ملخص سبورة صفية",
    "family": "summary",
    "icon": "🧩",
    "ornament": "chalk_dash",
    "radius": 22,
    "elevation": "flat",
    "headerAlign": "right",
    "numStyle": "circle",
    "gridMode": "auto"
  },
  {
    "id": "st_011",
    "name": "القاعدة والمثال المحوري",
    "family": "concept",
    "icon": "💡",
    "ornament": "top_bar",
    "radius": 30,
    "elevation": "soft",
    "headerAlign": "right",
    "numStyle": "square",
    "gridMode": "auto"
  },
  {
    "id": "st_012",
    "name": "مفهوم 3D بارز",
    "family": "concept",
    "icon": "💡",
    "ornament": "radial_glow",
    "radius": 32,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "auto"
  },
  {
    "id": "st_013",
    "name": "بطاقة مصطلح وتعريف",
    "family": "concept",
    "icon": "💡",
    "ornament": "double_frame",
    "radius": 24,
    "elevation": "outline",
    "headerAlign": "right",
    "numStyle": "pill",
    "gridMode": "auto"
  },
  {
    "id": "st_014",
    "name": "لوح قاعدة أندلسي",
    "family": "concept",
    "icon": "💡",
    "ornament": "andalus_arch",
    "radius": 30,
    "elevation": "soft",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "auto"
  },
  {
    "id": "st_015",
    "name": "تعريف سويسري دقيق",
    "family": "concept",
    "icon": "💡",
    "ornament": "editorial_grid",
    "radius": 16,
    "elevation": "flat",
    "headerAlign": "right",
    "numStyle": "square",
    "gridMode": "auto"
  },
  {
    "id": "st_016",
    "name": "مفتاح الفهم الذهبي",
    "family": "concept",
    "icon": "💡",
    "ornament": "ribbon_top",
    "radius": 28,
    "elevation": "deep3d",
    "headerAlign": "right",
    "numStyle": "circle",
    "gridMode": "auto"
  },
  {
    "id": "st_017",
    "name": "بطاقة فقهية مؤصّلة",
    "family": "concept",
    "icon": "💡",
    "ornament": "corner_brackets",
    "radius": 26,
    "elevation": "outline",
    "headerAlign": "center",
    "numStyle": "outline",
    "gridMode": "auto"
  },
  {
    "id": "st_018",
    "name": "تعريف مع تنبيه ذكي",
    "family": "concept",
    "icon": "💡",
    "ornament": "top_bar",
    "radius": 24,
    "elevation": "striped",
    "headerAlign": "right",
    "numStyle": "pill",
    "gridMode": "auto"
  },
  {
    "id": "st_019",
    "name": "لوحة مفهوم للبراعم",
    "family": "concept",
    "icon": "💡",
    "ornament": "dots_confetti",
    "radius": 34,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "auto"
  },
  {
    "id": "st_020",
    "name": "بطاقة تعريف على سبورة",
    "family": "concept",
    "icon": "💡",
    "ornament": "chalk_dash",
    "radius": 22,
    "elevation": "flat",
    "headerAlign": "right",
    "numStyle": "outline",
    "gridMode": "auto"
  },
  {
    "id": "st_021",
    "name": "مقارنة VS الكلاسيكية",
    "family": "compare",
    "icon": "⚖️",
    "ornament": "top_bar",
    "radius": 26,
    "elevation": "soft",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "double"
  },
  {
    "id": "st_022",
    "name": "كفّتا الميزان 3D",
    "family": "compare",
    "icon": "⚖️",
    "ornament": "radial_glow",
    "radius": 30,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "double"
  },
  {
    "id": "st_023",
    "name": "جدول فروق سويسري",
    "family": "compare",
    "icon": "⚖️",
    "ornament": "editorial_grid",
    "radius": 16,
    "elevation": "outline",
    "headerAlign": "right",
    "numStyle": "square",
    "gridMode": "double"
  },
  {
    "id": "st_024",
    "name": "عمودان بإطار أندلسي",
    "family": "compare",
    "icon": "⚖️",
    "ornament": "andalus_arch",
    "radius": 28,
    "elevation": "soft",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "double"
  },
  {
    "id": "st_025",
    "name": "مقارنة سريعة مؤطّرة",
    "family": "compare",
    "icon": "⚖️",
    "ornament": "double_frame",
    "radius": 20,
    "elevation": "outline",
    "headerAlign": "center",
    "numStyle": "pill",
    "gridMode": "double"
  },
  {
    "id": "st_026",
    "name": "ثنائية ألوان متباينة",
    "family": "compare",
    "icon": "⚖️",
    "ornament": "ribbon_top",
    "radius": 26,
    "elevation": "striped",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "double"
  },
  {
    "id": "st_027",
    "name": "مقابل منهجي أكاديمي",
    "family": "compare",
    "icon": "⚖️",
    "ornament": "corner_brackets",
    "radius": 22,
    "elevation": "soft",
    "headerAlign": "right",
    "numStyle": "outline",
    "gridMode": "double"
  },
  {
    "id": "st_028",
    "name": "مقارنة مرحة للبراعم",
    "family": "compare",
    "icon": "⚖️",
    "ornament": "dots_confetti",
    "radius": 32,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "double"
  },
  {
    "id": "st_029",
    "name": "مقارنة سبورة صفية",
    "family": "compare",
    "icon": "⚖️",
    "ornament": "chalk_dash",
    "radius": 20,
    "elevation": "flat",
    "headerAlign": "center",
    "numStyle": "square",
    "gridMode": "double"
  },
  {
    "id": "st_030",
    "name": "بطاقتان متوازيتان فاخرتان",
    "family": "compare",
    "icon": "⚖️",
    "ornament": "radial_glow",
    "radius": 28,
    "elevation": "soft",
    "headerAlign": "right",
    "numStyle": "pill",
    "gridMode": "double"
  },
  {
    "id": "st_031",
    "name": "سلّم الخطوات المتصل",
    "family": "steps",
    "icon": "🪜",
    "ornament": "top_bar",
    "radius": 24,
    "elevation": "soft",
    "headerAlign": "right",
    "numStyle": "circle",
    "gridMode": "single"
  },
  {
    "id": "st_032",
    "name": "مسار 3D متدرّج",
    "family": "steps",
    "icon": "🪜",
    "ornament": "radial_glow",
    "radius": 28,
    "elevation": "deep3d",
    "headerAlign": "right",
    "numStyle": "gold_gem",
    "gridMode": "single"
  },
  {
    "id": "st_033",
    "name": "خط زمني تحريري",
    "family": "steps",
    "icon": "🪜",
    "ornament": "editorial_grid",
    "radius": 18,
    "elevation": "outline",
    "headerAlign": "right",
    "numStyle": "square",
    "gridMode": "single"
  },
  {
    "id": "st_034",
    "name": "مراحل بإطار مزدوج",
    "family": "steps",
    "icon": "🪜",
    "ornament": "double_frame",
    "radius": 22,
    "elevation": "soft",
    "headerAlign": "center",
    "numStyle": "pill",
    "gridMode": "single"
  },
  {
    "id": "st_035",
    "name": "خوارزمية حل منظّمة",
    "family": "steps",
    "icon": "🪜",
    "ornament": "corner_brackets",
    "radius": 20,
    "elevation": "striped",
    "headerAlign": "right",
    "numStyle": "square",
    "gridMode": "single"
  },
  {
    "id": "st_036",
    "name": "دليل عملي خطوة بخطوة",
    "family": "steps",
    "icon": "🪜",
    "ornament": "ribbon_top",
    "radius": 26,
    "elevation": "deep3d",
    "headerAlign": "right",
    "numStyle": "circle",
    "gridMode": "single"
  },
  {
    "id": "st_037",
    "name": "مسار أندلسي متسلسل",
    "family": "steps",
    "icon": "🪜",
    "ornament": "andalus_arch",
    "radius": 28,
    "elevation": "soft",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "single"
  },
  {
    "id": "st_038",
    "name": "رحلة بطل للبراعم",
    "family": "steps",
    "icon": "🪜",
    "ornament": "dots_confetti",
    "radius": 32,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "single"
  },
  {
    "id": "st_039",
    "name": "خطوات سبورة واضحة",
    "family": "steps",
    "icon": "🪜",
    "ornament": "chalk_dash",
    "radius": 20,
    "elevation": "flat",
    "headerAlign": "right",
    "numStyle": "outline",
    "gridMode": "single"
  },
  {
    "id": "st_040",
    "name": "وصفة علمية مرقّمة",
    "family": "steps",
    "icon": "🪜",
    "ornament": "top_bar",
    "radius": 24,
    "elevation": "outline",
    "headerAlign": "right",
    "numStyle": "pill",
    "gridMode": "single"
  },
  {
    "id": "st_041",
    "name": "مخطوطة أميري الفاخرة",
    "family": "quote",
    "icon": "✨",
    "ornament": "double_frame",
    "radius": 32,
    "elevation": "soft",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "single"
  },
  {
    "id": "st_042",
    "name": "لوحة أندلسية مذهّبة",
    "family": "quote",
    "icon": "✨",
    "ornament": "andalus_arch",
    "radius": 34,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "single"
  },
  {
    "id": "st_043",
    "name": "اقتباس تحريري سويسري",
    "family": "quote",
    "icon": "✨",
    "ornament": "top_bar",
    "radius": 20,
    "elevation": "flat",
    "headerAlign": "center",
    "numStyle": "outline",
    "gridMode": "single"
  },
  {
    "id": "st_044",
    "name": "برواز متحفي ملكي",
    "family": "quote",
    "icon": "✨",
    "ornament": "corner_brackets",
    "radius": 26,
    "elevation": "outline",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "single"
  },
  {
    "id": "st_045",
    "name": "إشراقة تربوية 3D",
    "family": "quote",
    "icon": "✨",
    "ornament": "radial_glow",
    "radius": 34,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "single"
  },
  {
    "id": "st_046",
    "name": "آية وفائدة مركّزة",
    "family": "quote",
    "icon": "✨",
    "ornament": "ribbon_top",
    "radius": 28,
    "elevation": "soft",
    "headerAlign": "center",
    "numStyle": "pill",
    "gridMode": "single"
  },
  {
    "id": "st_047",
    "name": "همسة علمية نقية",
    "family": "quote",
    "icon": "✨",
    "ornament": "editorial_grid",
    "radius": 22,
    "elevation": "flat",
    "headerAlign": "center",
    "numStyle": "outline",
    "gridMode": "single"
  },
  {
    "id": "st_048",
    "name": "حكمة مشرقة للبراعم",
    "family": "quote",
    "icon": "✨",
    "ornament": "dots_confetti",
    "radius": 34,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "single"
  },
  {
    "id": "st_049",
    "name": "حكمة على سبورة",
    "family": "quote",
    "icon": "✨",
    "ornament": "chalk_dash",
    "radius": 24,
    "elevation": "flat",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "single"
  },
  {
    "id": "st_050",
    "name": "لوحة إضاءة كلاسيكية",
    "family": "quote",
    "icon": "✨",
    "ornament": "double_frame",
    "radius": 30,
    "elevation": "striped",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "single"
  },
  {
    "id": "st_051",
    "name": "عقدة مركزية وفروع",
    "family": "mindmap",
    "icon": "🧠",
    "ornament": "radial_glow",
    "radius": 28,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "double"
  },
  {
    "id": "st_052",
    "name": "شجرة مفاهيم منظّمة",
    "family": "mindmap",
    "icon": "🧠",
    "ornament": "top_bar",
    "radius": 24,
    "elevation": "soft",
    "headerAlign": "center",
    "numStyle": "pill",
    "gridMode": "double"
  },
  {
    "id": "st_053",
    "name": "خريطة علاقات Bento",
    "family": "mindmap",
    "icon": "🧠",
    "ornament": "editorial_grid",
    "radius": 20,
    "elevation": "outline",
    "headerAlign": "center",
    "numStyle": "square",
    "gridMode": "double"
  },
  {
    "id": "st_054",
    "name": "تشجير أندلسي متناظر",
    "family": "mindmap",
    "icon": "🧠",
    "ornament": "andalus_arch",
    "radius": 28,
    "elevation": "soft",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "double"
  },
  {
    "id": "st_055",
    "name": "مخطط هرمي تعليمي",
    "family": "mindmap",
    "icon": "🧠",
    "ornament": "double_frame",
    "radius": 22,
    "elevation": "striped",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "double"
  },
  {
    "id": "st_056",
    "name": "خريطة مراجعة شاملة",
    "family": "mindmap",
    "icon": "🧠",
    "ornament": "corner_brackets",
    "radius": 24,
    "elevation": "soft",
    "headerAlign": "center",
    "numStyle": "outline",
    "gridMode": "double"
  },
  {
    "id": "st_057",
    "name": "فروع ملونة للبراعم",
    "family": "mindmap",
    "icon": "🧠",
    "ornament": "dots_confetti",
    "radius": 32,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "double"
  },
  {
    "id": "st_058",
    "name": "خريطة سبورة ذهنية",
    "family": "mindmap",
    "icon": "🧠",
    "ornament": "chalk_dash",
    "radius": 20,
    "elevation": "flat",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "double"
  },
  {
    "id": "st_059",
    "name": "جذع الفكرة الرئيسية",
    "family": "mindmap",
    "icon": "🧠",
    "ornament": "ribbon_top",
    "radius": 26,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "double"
  },
  {
    "id": "st_060",
    "name": "شبكة أفكار مترابطة",
    "family": "mindmap",
    "icon": "🧠",
    "ornament": "top_bar",
    "radius": 24,
    "elevation": "outline",
    "headerAlign": "center",
    "numStyle": "pill",
    "gridMode": "double"
  },
  {
    "id": "st_061",
    "name": "بطاقة سؤال وإجابة",
    "family": "qa",
    "icon": "❓",
    "ornament": "top_bar",
    "radius": 26,
    "elevation": "soft",
    "headerAlign": "right",
    "numStyle": "pill",
    "gridMode": "single"
  },
  {
    "id": "st_062",
    "name": "اختبر نفسك 3D",
    "family": "qa",
    "icon": "❓",
    "ornament": "radial_glow",
    "radius": 30,
    "elevation": "deep3d",
    "headerAlign": "right",
    "numStyle": "circle",
    "gridMode": "single"
  },
  {
    "id": "st_063",
    "name": "فلاش كارد للمراجعة",
    "family": "qa",
    "icon": "❓",
    "ornament": "double_frame",
    "radius": 28,
    "elevation": "outline",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "single"
  },
  {
    "id": "st_064",
    "name": "سؤال وتعليل علمي",
    "family": "qa",
    "icon": "❓",
    "ornament": "editorial_grid",
    "radius": 20,
    "elevation": "striped",
    "headerAlign": "right",
    "numStyle": "square",
    "gridMode": "single"
  },
  {
    "id": "st_065",
    "name": "3 أسئلة ذهبية سريعة",
    "family": "qa",
    "icon": "❓",
    "ornament": "ribbon_top",
    "radius": 24,
    "elevation": "soft",
    "headerAlign": "right",
    "numStyle": "circle",
    "gridMode": "single"
  },
  {
    "id": "st_066",
    "name": "ليلة الامتحان المركّزة",
    "family": "qa",
    "icon": "❓",
    "ornament": "corner_brackets",
    "radius": 22,
    "elevation": "outline",
    "headerAlign": "right",
    "numStyle": "pill",
    "gridMode": "single"
  },
  {
    "id": "st_067",
    "name": "تحدّي البراعم الممتع",
    "family": "qa",
    "icon": "❓",
    "ornament": "dots_confetti",
    "radius": 34,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "single"
  },
  {
    "id": "st_068",
    "name": "سؤال سبورة تفاعلي",
    "family": "qa",
    "icon": "❓",
    "ornament": "chalk_dash",
    "radius": 22,
    "elevation": "flat",
    "headerAlign": "right",
    "numStyle": "outline",
    "gridMode": "single"
  },
  {
    "id": "st_069",
    "name": "صواب وتصحيح فوري",
    "family": "qa",
    "icon": "❓",
    "ornament": "andalus_arch",
    "radius": 26,
    "elevation": "soft",
    "headerAlign": "right",
    "numStyle": "gold_gem",
    "gridMode": "single"
  },
  {
    "id": "st_070",
    "name": "بطاقة تثبيت الحفظ",
    "family": "qa",
    "icon": "❓",
    "ornament": "top_bar",
    "radius": 28,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "pill",
    "gridMode": "single"
  },
  {
    "id": "st_071",
    "name": "قانون وتطبيق محلول",
    "family": "formula",
    "icon": "📐",
    "ornament": "editorial_grid",
    "radius": 22,
    "elevation": "soft",
    "headerAlign": "right",
    "numStyle": "square",
    "gridMode": "single"
  },
  {
    "id": "st_072",
    "name": "صندوق معادلة 3D",
    "family": "formula",
    "icon": "📐",
    "ornament": "radial_glow",
    "radius": 28,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "single"
  },
  {
    "id": "st_073",
    "name": "قاعدة نحوية وإعراب",
    "family": "formula",
    "icon": "📐",
    "ornament": "andalus_arch",
    "radius": 26,
    "elevation": "soft",
    "headerAlign": "right",
    "numStyle": "gold_gem",
    "gridMode": "single"
  },
  {
    "id": "st_074",
    "name": "خطوات الحل النموذجي",
    "family": "formula",
    "icon": "📐",
    "ornament": "top_bar",
    "radius": 20,
    "elevation": "outline",
    "headerAlign": "right",
    "numStyle": "circle",
    "gridMode": "single"
  },
  {
    "id": "st_075",
    "name": "قانون + ملاحظة هامة",
    "family": "formula",
    "icon": "📐",
    "ornament": "double_frame",
    "radius": 24,
    "elevation": "striped",
    "headerAlign": "right",
    "numStyle": "pill",
    "gridMode": "single"
  },
  {
    "id": "st_076",
    "name": "بطاقة وحدات وقياسات",
    "family": "formula",
    "icon": "📐",
    "ornament": "corner_brackets",
    "radius": 20,
    "elevation": "soft",
    "headerAlign": "right",
    "numStyle": "square",
    "gridMode": "single"
  },
  {
    "id": "st_077",
    "name": "مقارنة قانونين أساسيين",
    "family": "formula",
    "icon": "📐",
    "ornament": "ribbon_top",
    "radius": 24,
    "elevation": "outline",
    "headerAlign": "center",
    "numStyle": "pill",
    "gridMode": "double"
  },
  {
    "id": "st_078",
    "name": "معادلات على سبورة",
    "family": "formula",
    "icon": "📐",
    "ornament": "chalk_dash",
    "radius": 22,
    "elevation": "flat",
    "headerAlign": "right",
    "numStyle": "circle",
    "gridMode": "single"
  },
  {
    "id": "st_079",
    "name": "حساب سهل للبراعم",
    "family": "formula",
    "icon": "📐",
    "ornament": "dots_confetti",
    "radius": 32,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "single"
  },
  {
    "id": "st_080",
    "name": "ورقة قوانين مركّزة",
    "family": "formula",
    "icon": "📐",
    "ornament": "editorial_grid",
    "radius": 18,
    "elevation": "outline",
    "headerAlign": "right",
    "numStyle": "outline",
    "gridMode": "double"
  },
  {
    "id": "st_081",
    "name": "بطاقة البراعم المشكّلة",
    "family": "story",
    "icon": "🌟",
    "ornament": "dots_confetti",
    "radius": 34,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "single"
  },
  {
    "id": "st_082",
    "name": "حكاية وعبرة مصوّرة",
    "family": "story",
    "icon": "🌟",
    "ornament": "radial_glow",
    "radius": 34,
    "elevation": "soft",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "single"
  },
  {
    "id": "st_083",
    "name": "نجوم التعلّم السعيدة",
    "family": "story",
    "icon": "🌟",
    "ornament": "ribbon_top",
    "radius": 32,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "auto"
  },
  {
    "id": "st_084",
    "name": "مغامرة في 3 خطوات",
    "family": "story",
    "icon": "🌟",
    "ornament": "dots_confetti",
    "radius": 30,
    "elevation": "soft",
    "headerAlign": "right",
    "numStyle": "circle",
    "gridMode": "single"
  },
  {
    "id": "st_085",
    "name": "بطاقة حفظ سريعة للصغار",
    "family": "story",
    "icon": "🌟",
    "ornament": "double_frame",
    "radius": 32,
    "elevation": "outline",
    "headerAlign": "center",
    "numStyle": "pill",
    "gridMode": "single"
  },
  {
    "id": "st_086",
    "name": "قاعدة صغيرة بأمثلة",
    "family": "story",
    "icon": "🌟",
    "ornament": "top_bar",
    "radius": 30,
    "elevation": "deep3d",
    "headerAlign": "right",
    "numStyle": "circle",
    "gridMode": "auto"
  },
  {
    "id": "st_087",
    "name": "لوحة تشجيع وتميّز",
    "family": "story",
    "icon": "🌟",
    "ornament": "andalus_arch",
    "radius": 32,
    "elevation": "soft",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "single"
  },
  {
    "id": "st_088",
    "name": "أبطال القراءة المشكّلة",
    "family": "story",
    "icon": "🌟",
    "ornament": "dots_confetti",
    "radius": 34,
    "elevation": "striped",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "auto"
  },
  {
    "id": "st_089",
    "name": "بطاقة قيم وأخلاق",
    "family": "story",
    "icon": "🌟",
    "ornament": "corner_brackets",
    "radius": 30,
    "elevation": "soft",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "single"
  },
  {
    "id": "st_090",
    "name": "ملخص مرح بالألوان",
    "family": "story",
    "icon": "🌟",
    "ornament": "radial_glow",
    "radius": 32,
    "elevation": "deep3d",
    "headerAlign": "right",
    "numStyle": "pill",
    "gridMode": "auto"
  },
  {
    "id": "st_091",
    "name": "سويسري تحريري فاخر",
    "family": "editorial",
    "icon": "📰",
    "ornament": "editorial_grid",
    "radius": 16,
    "elevation": "flat",
    "headerAlign": "right",
    "numStyle": "square",
    "gridMode": "auto"
  },
  {
    "id": "st_092",
    "name": "غلاف مجلّة تعليمية",
    "family": "editorial",
    "icon": "📰",
    "ornament": "double_frame",
    "radius": 24,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "auto"
  },
  {
    "id": "st_093",
    "name": "أبل Keynote النظيف",
    "family": "editorial",
    "icon": "📰",
    "ornament": "radial_glow",
    "radius": 28,
    "elevation": "soft",
    "headerAlign": "right",
    "numStyle": "pill",
    "gridMode": "auto"
  },
  {
    "id": "st_094",
    "name": "إنفوغرافيك أرقام وحقائق",
    "family": "editorial",
    "icon": "📰",
    "ornament": "top_bar",
    "radius": 22,
    "elevation": "deep3d",
    "headerAlign": "right",
    "numStyle": "square",
    "gridMode": "double"
  },
  {
    "id": "st_095",
    "name": "عمودان صحفيان أنيقان",
    "family": "editorial",
    "icon": "📰",
    "ornament": "editorial_grid",
    "radius": 16,
    "elevation": "outline",
    "headerAlign": "right",
    "numStyle": "outline",
    "gridMode": "double"
  },
  {
    "id": "st_096",
    "name": "ملصق صفي جداري",
    "family": "editorial",
    "icon": "📰",
    "ornament": "ribbon_top",
    "radius": 26,
    "elevation": "striped",
    "headerAlign": "center",
    "numStyle": "circle",
    "gridMode": "auto"
  },
  {
    "id": "st_097",
    "name": "بوستر محاضرة أكاديمية",
    "family": "editorial",
    "icon": "📰",
    "ornament": "corner_brackets",
    "radius": 22,
    "elevation": "outline",
    "headerAlign": "right",
    "numStyle": "gold_gem",
    "gridMode": "auto"
  },
  {
    "id": "st_098",
    "name": "شريحة عرض تقديمي 16:9",
    "family": "editorial",
    "icon": "📰",
    "ornament": "top_bar",
    "radius": 24,
    "elevation": "soft",
    "headerAlign": "right",
    "numStyle": "pill",
    "gridMode": "double"
  },
  {
    "id": "st_099",
    "name": "لوحة مينيمل نوردية",
    "family": "editorial",
    "icon": "📰",
    "ornament": "none",
    "radius": 20,
    "elevation": "flat",
    "headerAlign": "right",
    "numStyle": "outline",
    "gridMode": "single"
  },
  {
    "id": "st_100",
    "name": "تحفة معرض تعليمي",
    "family": "editorial",
    "icon": "📰",
    "ornament": "andalus_arch",
    "radius": 30,
    "elevation": "deep3d",
    "headerAlign": "center",
    "numStyle": "gold_gem",
    "gridMode": "auto"
  }
];

export function getCardStyleById(id: string): CardStyle100 {
  return CARD_STYLES_100.find((s) => s.id === id) || CARD_STYLES_100[0];
}
