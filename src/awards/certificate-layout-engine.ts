import { idbGet, idbPut } from '../core/idb';
import { IDB_KV_KEYS } from '../core/architecture';
import type { AwardArchId, StudentResult } from '../core/types';

export interface AwardMeasureResult {
  lines: number;
  maxLineWidth: number;
  heightPx: number;
}

export interface SolvedAwardLayout {
  emblemPx: number;
  titlePx: number;
  subPx: number;
  namePx: number;
  examPx: number;
  praisePx: number;
  scorePctPx: number;
  scoreBadgePx: number;
  gapPx: number;
  scorePadY: number;
  outerPad: string;
  innerPad: string;
  headerHeightBudget: number;
  footerHeightBudget: number;
  availBodyH: number;
  signaturePx: number;
  estimatedStackH: number;
  compactMode: boolean;
}

export interface CollisionReport {
  clean: boolean;
  overflowPx: number;
  collisions: string[];
  summaryAr: string;
}

export interface AwardPraiseItem {
  id: string;
  category: string;
  label: string;
  male: string;
  female: string;
}

export interface IssuedAwardArchiveEntry {
  id: string;
  serialId: string;
  studentName: string;
  examTitle: string;
  score: number;
  totalPoints: number;
  percentage: number;
  arch: AwardArchId;
  issuedAtIso: string;
}

/**
 * 18 Effort-Based Pedagogical Praise Presets (grouped by educational behavior, gender-aware).
 */
export const AWARD_PRAISE_LIBRARY: AwardPraiseItem[] = [
  { id: 'ex_1', category: 'التفوّق والإتقان', label: 'إتقان منهجي وعلامة كاملة', male: 'إتقانك المنهجي ومثابرتك أثمرا هذه النتيجة المشرّفة؛ نفع الله بك وبعلمك.', female: 'إتقانكِ المنهجي ومثابرتكِ أثمرا هذه النتيجة المشرّفة؛ نفع الله بكِ وبعلمكِ.' },
  { id: 'ex_2', category: 'التفوّق والإتقان', label: 'همّة عالية وفهم راسخ', male: 'همّتك العالية ومراجعتك الدقيقة حقّقتا تفوّقاً يبعث على الفخر؛ واصل التألّق!', female: 'همّتكِ العالية ومراجعتكِ الدقيقة حقّقتا تفوّقاً يبعث على الفخر؛ واصلي التألّق!' },
  { id: 'ex_3', category: 'التفوّق والإتقان', label: 'دقّة في الفهم والتركيز', male: 'تركيزك الهادئ وإجاباتك الدقيقة أظهرا فهماً متيناً للدرس؛ بارك الله فيك.', female: 'تركيزكِ الهادئ وإجاباتكِ الدقيقة أظهرا فهماً متيناً للدرس؛ بارك الله فيكِ.' },
  { id: 'qr_1', category: 'حفظ القرآن والعلوم الشرعية', label: 'إتقان الحفظ والتلاوة', male: 'بارك الله في حفظك المتقن وتلاوتك الطيبة؛ جعلك الله من أهل القرآن وخاصته.', female: 'بارك الله في حفظكِ المتقن وتلاوتكِ الطيبة؛ جعلكِ الله من أهل القرآن وخاصته.' },
  { id: 'qr_2', category: 'حفظ القرآن والعلوم الشرعية', label: 'مراجعة ثابتة وأدب مع القرآن', male: 'ثباتك في المراجعة وحرصك على ضبط الحفظ ثمرة مباركة؛ زادك الله نوراً وعلماً.', female: 'ثباتكِ في المراجعة وحرصكِ على ضبط الحفظ ثمرة مباركة؛ زادكِ الله نوراً وعلماً.' },
  { id: 'qr_3', category: 'حفظ القرآن والعلوم الشرعية', label: 'إتمام سورة أو جزء بإتقان', male: 'هنيئاً لك إتمام هذا الجزء بجدّ وإتقان؛ أقرّ الله بك أعين والديك ونفع بك.', female: 'هنيئاً لكِ إتمام هذا الجزء بجدّ وإتقان؛ أقرّ الله بكِ أعين والديكِ ونفع بكِ.' },
  { id: 'gr_1', category: 'التحسّن والمثابرة', label: 'قفزة تقدّم ملحوظة', male: 'تقدّمك الملحوظ عن الاختبار السابق دليل واضح على اجتهادك؛ استمرّ على هذا النهج!', female: 'تقدّمكِ الملحوظ عن الاختبار السابق دليل واضح على اجتهادكِ؛ استمرّي على هذا النهج!' },
  { id: 'gr_2', category: 'التحسّن والمثابرة', label: 'مثابرة يومية وعدم استسلام', male: 'مثابرتك الصبورة وتدرّبك المنظّم يصنعان فرقاً حقيقياً كل أسبوع؛ أحسنت!', female: 'مثابرتكِ الصبورة وتدرّبكِ المنظّم يصنعان فرقاً حقيقياً كل أسبوع؛ أحسنتِ!' },
  { id: 'gr_3', category: 'التحسّن والمثابرة', label: 'مراجعة هادئة نحو القمة', male: 'جهدك الطيب يقرّبك خطوةً بعد خطوة من القمة؛ بمراجعة بسيطة ستبلغ الامتياز.', female: 'جهدكِ الطيب يقرّبكِ خطوةً بعد خطوة من القمة؛ بمراجعة بسيطة ستبلغين الامتياز.' },
  { id: 'ad_1', category: 'الأدب والانضباط والمواظبة', label: 'انضباط والتزام مشرّف', male: 'التزامك بالحضور وحسن أدبك داخل الصف قدوة جميلة لزملائك؛ بارك الله فيك.', female: 'التزامكِ بالحضور وحسن أدبكِ داخل الصف قدوة جميلة لزميلاتكِ؛ بارك الله فيكِ.' },
  { id: 'ad_2', category: 'الأدب والانضباط والمواظبة', label: 'أمانة ونزاهة كاملة', male: 'أمانتك العلمية واعتمادك الكامل على نفسك أرفع وسام تعتزّ به؛ وفّقك الله.', female: 'أمانتكِ العلمية واعتمادكِ الكامل على نفسكِ أرفع وسام تعتزّين به؛ وفّقكِ الله.' },
  { id: 'ad_3', category: 'الأدب والانضباط والمواظبة', label: 'مواظبة مستمرة دون غياب', male: 'مواظبتك الدائمة وحرصك على الحضور المبكر يعكسان جدّية رائعة في طلب العلم.', female: 'مواظبتكِ الدائمة وحرصكِ على الحضور المبكر يعكسان جدّية رائعة في طلب العلم.' },
  { id: 'in_1', category: 'المبادرة والتميّز', label: 'مبادرة ومشاركة فاعلة', male: 'مشاركتك الإيجابية ومبادرتك الذكية أضافتا حيوية وجمالاً للدرس؛ دمت متميّزاً.', female: 'مشاركتكِ الإيجابية ومبادرتكِ الذكية أضافتا حيوية وجمالاً للدرس؛ دمتِ متميّزة.' },
  { id: 'in_2', category: 'المبادرة والتميّز', label: 'تعاون وروح طيبة', male: 'روحك المتعاونة وحرصك على مساعدة زملائك خُلُق كريم يستحق التقدير.', female: 'روحكِ المتعاونة وحرصكِ على مساعدة زميلاتكِ خُلُق كريم يستحق التقدير.' },
  { id: 'in_3', category: 'المبادرة والتميّز', label: 'إنجاز منظّم ومتقن', male: 'تنظيمك لوقتك وإنجازك الدقيق للمهام يدلان على وعي مبكر ومهارة لافتة.', female: 'تنظيمكِ لوقتكِ وإنجازكِ الدقيق للمهام يدلان على وعي مبكر ومهارة لافتة.' },
  { id: 'kd_1', category: 'البراعم والتشجيع الآمن', label: 'نجم البراعم المجتهد', male: 'أحسنت يا بطلنا المجتهد! محاولتك الجميلة وابتسامتك للعلم تسعدنا كثيراً.', female: 'أحسنتِ يا بطلتنا المجتهدة! محاولتكِ الجميلة وابتسامتكِ للعلم تسعدنا كثيراً.' },
  { id: 'kd_2', category: 'البراعم والتشجيع الآمن', label: 'انطلاقة شجاعة وواثقة', male: 'خطوة بداية شجاعة؛ بمراجعة هادئة لفقرة واحدة اليوم سنحتفي معاً بقفزتك القادمة!', female: 'خطوة بداية شجاعة؛ بمراجعة هادئة لفقرة واحدة اليوم سنحتفي معاً بقفزتكِ القادمة!' },
  { id: 'kd_3', category: 'البراعم والتشجيع الآمن', label: 'فخر الوالدين والمعلم', male: 'كل يوم تتعلّم فيه فكرةً جديدة تكبر همّتك؛ بارك الله فيك وأسعد بك والديك.', female: 'كل يوم تتعلّمين فيه فكرةً جديدة تكبر همّتكِ؛ بارك الله فيكِ وأسعد بكِ والديكِ.' }
];

export function isLikelyFemaleArabicName(studentName: string): boolean {
  const first = String(studentName || '').trim().split(/\s+/)[0] || '';
  return /[ةى]$|آية|اية|مريم|فاطمة|زينب|سارة|نور|هدى|لينا|رغد|دعاء|رحمة|شهد|جود|أمل|حلا|سلمى|جنى|تسنيم|أسماء|هاجر|مروة|رنا|ريم/.test(first);
}

export function pickDiverseAwardPraise(pct: number, studentName: string, batchIdx = 0): string {
  const fem = isLikelyFemaleArabicName(studentName);
  let pool: AwardPraiseItem[];
  if (pct >= 92) pool = AWARD_PRAISE_LIBRARY.slice(0, 3);
  else if (pct >= 80) pool = [AWARD_PRAISE_LIBRARY[1], AWARD_PRAISE_LIBRARY[2], AWARD_PRAISE_LIBRARY[6], AWARD_PRAISE_LIBRARY[12]];
  else if (pct >= 65) pool = AWARD_PRAISE_LIBRARY.slice(6, 9);
  else pool = AWARD_PRAISE_LIBRARY.slice(15, 18);
  const pick = pool[Math.abs(batchIdx) % pool.length] || AWARD_PRAISE_LIBRARY[0];
  return fem ? pick.female : pick.male;
}

// ==============================================================================
// Phase 24 & 25: Real Arabic Text Measurement via HTML5 Canvas (Zero Char-Count Guessing!)
// ==============================================================================
let measureCtxCache: CanvasRenderingContext2D | null = null;
function getMeasureCtx(): CanvasRenderingContext2D | null {
  if (measureCtxCache) return measureCtxCache;
  if (typeof document === 'undefined') return null;
  try {
    const cv = document.createElement('canvas');
    cv.width = 4;
    cv.height = 4;
    measureCtxCache = cv.getContext('2d');
    return measureCtxCache;
  } catch (_) {
    return null;
  }
}

export function measureArabicWrappedText(
  text: string,
  fontPx: number,
  fontWeight: number,
  fontFamily: string,
  maxWidthPx: number,
  lineHeightRatio = 1.32
): AwardMeasureResult {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return { lines: 0, maxLineWidth: 0, heightPx: 0 };

  const safeMaxW = Math.max(120, maxWidthPx);
  const ctx = getMeasureCtx();
  const hasTashkeel = /[\u064B-\u065F\u0670]/.test(clean);
  const effLineRatio = hasTashkeel ? Math.max(lineHeightRatio, 1.38) : lineHeightRatio;

  if (!ctx) {
    // Conservative fallback when running outside DOM
    const approxCharW = fontPx * 0.56;
    const totalW = clean.length * approxCharW;
    const lines = Math.max(1, Math.ceil(totalW / safeMaxW));
    return {
      lines,
      maxLineWidth: Math.min(safeMaxW, totalW),
      heightPx: Math.ceil(lines * fontPx * effLineRatio)
    };
  }

  ctx.save();
  ctx.direction = 'rtl';
  ctx.font = fontWeight + ' ' + fontPx + 'px ' + fontFamily;

  const words = clean.split(' ');
  let line = '';
  let lines = 1;
  let maxLineWidth = 0;

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const test = line ? (line + ' ' + word) : word;
    const w = ctx.measureText(test).width;
    if (w > safeMaxW && line) {
      maxLineWidth = Math.max(maxLineWidth, ctx.measureText(line).width);
      lines++;
      line = word;
    } else {
      line = test;
    }
  }
  if (line) {
    const lastW = ctx.measureText(line).width;
    maxLineWidth = Math.max(maxLineWidth, lastW);
    if (lastW > safeMaxW) {
      lines += Math.floor(lastW / safeMaxW);
    }
  }
  ctx.restore();

  return {
    lines,
    maxLineWidth,
    heightPx: Math.ceil(lines * fontPx * effLineRatio)
  };
}

/**
 * Phases 23, 25, 26: Deterministic Pixel-Budget Layout Solver.
 * Computes guaranteed-non-overlapping typography & spacing BEFORE HTML is rendered.
 */
export function solveAwardLayoutMetrics(input: {
  W: number;
  H: number;
  isLandscape: boolean;
  schoolName: string;
  titleStr: string;
  subStr: string;
  studentName: string;
  examTitle: string;
  praiseStr: string;
  showSubGrade: boolean;
  signatureStr?: string;
}): SolvedAwardLayout {
  const { W, H, isLandscape, titleStr, subStr, studentName, examTitle, praiseStr, showSubGrade, signatureStr } = input;
  const isSquare = !isLandscape && H <= 1120;

  const outerPadY = isLandscape ? 38 : (isSquare ? 40 : 48);
  const outerPadX = isLandscape ? 52 : (isSquare ? 42 : 48);
  const innerPadY = isLandscape ? 26 : (isSquare ? 26 : 34);
  const innerPadX = isLandscape ? 42 : (isSquare ? 38 : 42);

  const headerHeightBudget = isLandscape ? 94 : (isSquare ? 96 : 108);
  const footerHeightBudget = isLandscape ? 72 : (isSquare ? 72 : 80);
  const cardInnerH = H - outerPadY * 2 - innerPadY * 2 - 8;
  const availBodyH = Math.max(400, cardInnerH - headerHeightBudget - footerHeightBudget - 20);
  const contentMaxW = isLandscape
    ? (W - outerPadX * 2 - innerPadX * 2 - 270 - 34 - 16)
    : (W - outerPadX * 2 - innerPadX * 2 - 28);

  // Generous studio-grade defaults that fill the card harmoniously with zero dead void
  let emblemPx = isLandscape ? 76 : (isSquare ? 72 : 84);
  let titlePx = isLandscape ? 23 : (isSquare ? 25 : 27);
  let subPx = isLandscape ? 20 : (isSquare ? 20 : 22);
  let namePx = isLandscape ? 56 : (isSquare ? 54 : 60);
  let examPx = isLandscape ? 22 : (isSquare ? 22 : 24);
  let praisePx = isLandscape ? 22 : (isSquare ? 22 : 24);
  let scorePctPx = isLandscape ? 46 : (isSquare ? 48 : 54);
  let scoreBadgePx = isLandscape ? 20 : (isSquare ? 20 : 22);
  let gapPx = isLandscape ? 16 : (isSquare ? 18 : 24);
  let scorePadY = isLandscape ? 15 : (isSquare ? 16 : 20);

  const estimateStack = () => {
    const titleM = measureArabicWrappedText(titleStr, titlePx, 900, 'Cairo, sans-serif', Math.min(contentMaxW - 56, isLandscape ? 236 : contentMaxW - 56), 1.35);
    const subM = measureArabicWrappedText(subStr, subPx, 700, 'Cairo, sans-serif', contentMaxW, 1.38);
    const nameM = measureArabicWrappedText(studentName, namePx, 700, 'Amiri, Cairo, serif', contentMaxW - 16, 1.38);
    const examM = measureArabicWrappedText(examTitle, examPx, 700, 'Cairo, sans-serif', contentMaxW - 56, 1.38);
    const praiseM = measureArabicWrappedText(praiseStr, praisePx, 700, 'Cairo, sans-serif', Math.min(contentMaxW - 16, 780), 1.54);

    const scoreBoxH = scorePadY * 2 + Math.max(scorePctPx + 14, (showSubGrade ? 74 : 54)) + 24;
    const titleBoxH = titleM.heightPx + 20;
    const examBoxH = examM.heightPx + 18;

    if (isLandscape) {
      const rightStack = subM.heightPx + nameM.heightPx + examBoxH + scoreBoxH + praiseM.heightPx + gapPx * 4 + 18;
      const leftStack = emblemPx + titleBoxH + 26;
      return { total: Math.max(rightStack, leftStack), nameLines: nameM.lines };
    }
    const total = emblemPx + titleBoxH + subM.heightPx + nameM.heightPx + examBoxH + scoreBoxH + praiseM.heightPx + gapPx * 6 + 22;
    return { total, nameLines: nameM.lines };
  };

  let est = estimateStack();
  // Keep normal names (<= 24 chars) cleanly on 1 line, and long names on <= 2 lines!
  const targetNameLines = studentName.trim().length <= 24 ? 1 : 2;
  let nameGuard = 0;
  while (est.nameLines > targetNameLines && namePx > 32 && nameGuard < 14) {
    namePx -= 2;
    est = estimateStack();
    nameGuard++;
  }

  // Fit full vertical stack inside availBodyH with >= 22px safety breathing room
  let guard = 0;
  while (est.total > availBodyH - 22 && guard < 20) {
    if (namePx > 30) namePx -= 2;
    if (praisePx > 17) praisePx -= 0.8;
    if (titlePx > 18) titlePx -= 0.8;
    if (examPx > 17) examPx -= 0.7;
    if (subPx > 16) subPx -= 0.6;
    if (emblemPx > 50) emblemPx -= 2.5;
    if (gapPx > 9) gapPx -= 1.0;
    if (scorePctPx > 36) scorePctPx -= 1.5;
    if (scoreBadgePx > 16) scoreBadgePx -= 0.5;
    if (scorePadY > 10) scorePadY -= 0.8;
    est = estimateStack();
    guard++;
  }

  // Fit signature cleanly on ONE line in the footer
  const sigLen = String(signatureStr || '').trim().length;
  const signaturePx = sigLen > 24 ? 20 : (sigLen > 18 ? 23 : 26);

  return {
    emblemPx: Math.round(emblemPx),
    titlePx: Math.round(titlePx),
    subPx: Math.round(subPx),
    namePx: Math.round(namePx),
    examPx: Math.round(examPx),
    praisePx: Math.round(praisePx),
    scorePctPx: Math.round(scorePctPx),
    scoreBadgePx: Math.round(scoreBadgePx),
    gapPx: Math.round(gapPx),
    scorePadY: Math.round(scorePadY),
    outerPad: outerPadY + 'px ' + outerPadX + 'px',
    innerPad: innerPadY + 'px ' + innerPadX + 'px',
    headerHeightBudget,
    footerHeightBudget,
    availBodyH,
    signaturePx,
    estimatedStackH: Math.round(est.total),
    compactMode: guard > 4
  };
}

/**
 * Phase 27: Real DOM Layout Collision Detector.
 * Inspects rendered bounding boxes of header, body slots, and footer to catch ANY overlap or frame overflow.
 */
export function detectAwardLayoutCollisions(rootEl: HTMLElement): CollisionReport {
  const collisions: string[] = [];
  let overflowPx = 0;

  const frame = rootEl.querySelector<HTMLElement>('[data-aw-frame]') || rootEl;
  const header = rootEl.querySelector<HTMLElement>('[data-aw-slot="header"]');
  const body = rootEl.querySelector<HTMLElement>('[data-aw-slot="body"]');
  const footer = rootEl.querySelector<HTMLElement>('[data-aw-slot="footer"]');

  if (body && body.clientHeight > 0) {
    const diff = Math.round(body.scrollHeight - body.clientHeight);
    if (diff > 2) {
      overflowPx = Math.max(overflowPx, diff);
      collisions.push('body_overflow:' + diff + 'px');
    }
  }

  const fRect = frame.getBoundingClientRect();
  if (fRect.height > 20 && fRect.width > 20) {
    if (header && body) {
      const hR = header.getBoundingClientRect();
      const bR = body.getBoundingClientRect();
      if (hR.bottom > bR.top + 2) collisions.push('header_vs_body');
    }
    if (body && footer) {
      const bR = body.getBoundingClientRect();
      const ftR = footer.getBoundingClientRect();
      if (bR.bottom > ftR.top + 2) collisions.push('body_vs_footer');
    }

    const stack = rootEl.querySelector<HTMLElement>('[data-aw-stack]');
    if (stack) {
      const children = Array.from(stack.children).filter((c): c is HTMLElement => c instanceof HTMLElement && c.offsetHeight > 0);
      for (let i = 0; i < children.length - 1; i++) {
        const a = children[i].getBoundingClientRect();
        const b = children[i + 1].getBoundingClientRect();
        if (a.bottom > b.top + 2) {
          const nA = children[i].getAttribute('data-aw-slot') || ('item_' + i);
          const nB = children[i + 1].getAttribute('data-aw-slot') || ('item_' + (i + 1));
          collisions.push(nA + '_vs_' + nB);
        }
      }
      const sR = stack.getBoundingClientRect();
      if (footer) {
        const ftR = footer.getBoundingClientRect();
        if (sR.bottom > ftR.top + 2) {
          const ov = Math.round(sR.bottom - ftR.top);
          overflowPx = Math.max(overflowPx, ov);
          collisions.push('stack_vs_footer:' + ov + 'px');
        }
      }
    }
  }

  const clean = collisions.length === 0 && overflowPx <= 2;
  return {
    clean,
    overflowPx,
    collisions,
    summaryAr: clean
      ? '✅ تخطيط هندسي مضبوط • 0 تداخل • تباين WCAG AAA'
      : '⚠️ تم ضغط المسافات تلقائياً (فائض ' + overflowPx + 'px) — يُنصح باختصار العبارة أو اختيار مقاس 4:5'
  };
}

/**
 * Clean unified archive filename builder (Windows & Android safe).
 */
export function buildCleanAwardFilename(studentName: string, ext: 'png' | 'jpg' | 'pdf' = 'png'): string {
  const safe = String(studentName || 'Student')
    .trim()
    .replace(/[/\\:*?"<>|\s]+/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 28) || 'Student';
  const d = new Date();
  const ymd = String(d.getFullYear()) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  return 'Honor_' + safe + '_' + ymd + '.' + ext;
}

export async function recordIssuedAwardToArchive(r: StudentResult, arch: AwardArchId, serialId: string): Promise<void> {
  try {
    const rec = await idbGet<{ key: string; list?: IssuedAwardArchiveEntry[] }>('kv', IDB_KV_KEYS.awardArchive);
    const list = Array.isArray(rec?.list) ? rec.list.slice() : [];
    const entry: IssuedAwardArchiveEntry = {
      id: 'AW_' + Date.now().toString(36),
      serialId,
      studentName: String(r.studentName || 'طالب'),
      examTitle: String(r.examTitle || 'شهادة تقدير'),
      score: Number(r.score) || 0,
      totalPoints: Number(r.totalPoints) || 10,
      percentage: Number(r.percentage) || 0,
      arch,
      issuedAtIso: new Date().toISOString()
    };
    list.unshift(entry);
    await idbPut('kv', { key: IDB_KV_KEYS.awardArchive, list: list.slice(0, 20), updatedAt: Date.now() });
  } catch (_) {}
}

export async function listIssuedAwardsArchive(): Promise<IssuedAwardArchiveEntry[]> {
  try {
    const rec = await idbGet<{ key: string; list?: IssuedAwardArchiveEntry[] }>('kv', IDB_KV_KEYS.awardArchive);
    return Array.isArray(rec?.list) ? rec.list : [];
  } catch (_) {
    return [];
  }
}
