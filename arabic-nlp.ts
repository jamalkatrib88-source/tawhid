export type ArabicVerificationStatus =
  | 'arabic_verified'
  | 'arabic_likely'
  | 'language_unverified'
  | 'non_arabic'
  | 'arabic_translation'
  | 'multilingual';

export interface ArabicVerificationResult {
  status: ArabicVerificationStatus;
  confidence: number;
  arabicCharCount: number;
  latinCharCount: number;
  arabicRatio: number;
  extractionQuality: 'full_text' | 'abstract_body' | 'title_only' | 'empty';
  evidenceSummary: string;
}

const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const ARABIC_CHAR_RE = /[\u0600-\u06FF]/g;
const LATIN_CHAR_RE = /[A-Za-z]/g;
const TRANSLATION_HINT_RE = /(?:ترجمة|ترجمه|تعريب|مترجم|نقله الي العربيه|translated into arabic|arabic translation)/i;

const ARABIC_STOPWORDS = new Set([
  'في', 'من', 'الي', 'على', 'عن', 'مع', 'او', 'ثم', 'هذا', 'هذه', 'ذلك', 'تلك',
  'التي', 'الذي', 'الذين', 'كان', 'كانت', 'يكون', 'بين', 'حول', 'عند', 'بعد', 'قبل',
  'كما', 'قد', 'لم', 'لن', 'لا', 'ما', 'هو', 'هي', 'هم', 'ان', 'أن', 'اثر', 'دور', 'دراسه'
]);

const ARABIC_SYNONYM_CLUSTERS: Array<string[]> = [
  ['تجويد', 'تلاوه', 'قراءات', 'احكام النون', 'مخارج الحروف'],
  ['عقيده', 'توحيد', 'اصول الدين', 'ايمان'],
  ['فقه', 'احكام', 'عبادات', 'معاملات', 'شريعه'],
  ['ذبح', 'اضحيه', 'عقيقه', 'تذكيه', 'نحر'],
  ['نذر', 'يمين', 'كفاره', 'قسم'],
  ['تربيه', 'تعليم', 'مناهج', 'تدريس', 'بيداغوجيا', 'تقويم'],
  ['اختبار', 'امتحان', 'تقييم', 'قياس', 'اسئله'],
  ['محاسبه', 'تكاليف', 'موازنه', 'تدقيق', 'معايير', 'اداريه'],
  ['لزوجه التكاليف', 'سلوك التكاليف', 'التكاليف اللزجه', 'cost stickiness'],
  ['موازنه', 'موازنات', 'محركات التكلفه', 'driver based budgeting'],
  ['رياضيات', 'جبر', 'هندسه', 'تناسب', 'كسور', 'معادلات'],
  ['نحو', 'اعراب', 'جمله اسميه', 'جمله فعليه', 'صرف', 'لغه عربيه'],
  ['طاقه شمسيه', 'انفرتر', 'بطاريات', 'كهرباء']
];

export function normalizeArabicStrict(input: string): string {
  return String(input || '')
    .replace(ARABIC_DIACRITICS_RE, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/[^\u0600-\u06FFa-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function lightStemArabicToken(token: string): string {
  let t = normalizeArabicStrict(token);
  if (t.length <= 3) return t;
  if (t.startsWith('وال') && t.length > 5) t = t.slice(3);
  else if (t.startsWith('بال') && t.length > 5) t = t.slice(3);
  else if (t.startsWith('كال') && t.length > 5) t = t.slice(3);
  else if (t.startsWith('فال') && t.length > 5) t = t.slice(3);
  else if (t.startsWith('لل') && t.length > 4) t = t.slice(2);
  else if (t.startsWith('ال') && t.length > 4) t = t.slice(2);

  if (t.length > 5 && (t.endsWith('ات') || t.endsWith('ون') || t.endsWith('ين') || t.endsWith('ان'))) {
    t = t.slice(0, -2);
  }
  return t;
}

export function tokenizeArabicForRetrieval(text: string): string[] {
  const norm = normalizeArabicStrict(text);
  if (!norm) return [];
  return norm
    .split(' ')
    .filter((w) => w.length >= 2 && !ARABIC_STOPWORDS.has(w))
    .map((w) => lightStemArabicToken(w))
    .filter((w) => w.length >= 2);
}

export function expandArabicQuery(rawQuery: string): {
  original: string;
  normalized: string;
  coreTokens: string[];
  expandedTerms: string[];
} {
  const normalized = normalizeArabicStrict(rawQuery);
  const coreTokens = Array.from(new Set(tokenizeArabicForRetrieval(normalized)));
  const expanded = new Set<string>();

  ARABIC_SYNONYM_CLUSTERS.forEach((cluster) => {
    const hit = cluster.some((term) => {
      const nt = normalizeArabicStrict(term);
      return normalized.includes(nt) || coreTokens.includes(lightStemArabicToken(nt));
    });
    if (hit) {
      cluster.forEach((term) => {
        const nt = normalizeArabicStrict(term);
        if (nt && !normalized.includes(nt)) expanded.add(term);
      });
    }
  });

  return {
    original: String(rawQuery || '').trim(),
    normalized,
    coreTokens,
    expandedTerms: Array.from(expanded).slice(0, 6)
  };
}

/**
 * Robust Arabic Content Verification Pipeline:
 * NEVER equates an Arabic title with an Arabic full-text document!
 */
export function verifyArabicDocument(input: {
  title?: string;
  abstractText?: string;
  fullTextSample?: string;
  declaredLanguage?: string;
}): ArabicVerificationResult {
  const title = String(input.title || '').trim();
  const abs = String(input.abstractText || '').trim();
  const body = String(input.fullTextSample || '').trim();
  const decl = String(input.declaredLanguage || '').trim().toLowerCase();

  const substance = body.length >= 80 ? body : abs;
  const extractionQuality: ArabicVerificationResult['extractionQuality'] =
    body.length >= 120
      ? 'full_text'
      : abs.length >= 40
        ? 'abstract_body'
        : title.length > 0
          ? 'title_only'
          : 'empty';

  const countScript = (s: string) => {
    const ar = (s.match(ARABIC_CHAR_RE) || []).length;
    const la = (s.match(LATIN_CHAR_RE) || []).length;
    return { ar, la, total: ar + la };
  };

  const subCounts = countScript(substance);
  const allCounts = countScript(title + ' ' + substance);
  const ratio = subCounts.total > 0 ? subCounts.ar / subCounts.total : (allCounts.total > 0 ? allCounts.ar / allCounts.total : 0);
  const normAll = normalizeArabicStrict(title + ' ' + substance);

  if (allCounts.total === 0) {
    return {
      status: 'language_unverified',
      confidence: 0,
      arabicCharCount: 0,
      latinCharCount: 0,
      arabicRatio: 0,
      extractionQuality: 'empty',
      evidenceSummary: 'لا يوجد نص كافٍ للتحقق من اللغة.'
    };
  }

  // Translation detection
  if (TRANSLATION_HINT_RE.test(normAll) && allCounts.ar >= 20) {
    return {
      status: 'arabic_translation',
      confidence: Number(Math.min(0.95, 0.65 + ratio * 0.3).toFixed(2)),
      arabicCharCount: allCounts.ar,
      latinCharCount: allCounts.la,
      arabicRatio: Number(ratio.toFixed(2)),
      extractionQuality,
      evidenceSummary: 'إشارات نصية واضحة لعمل مترجم أو معرّب (' + allCounts.ar + ' حرف عربي).'
    };
  }

  // Substantial body/abstract available -> can verify Arabic authenticity!
  if (subCounts.total >= 50) {
    const subRatio = subCounts.ar / subCounts.total;
    if (subRatio >= 0.62 && subCounts.ar >= 60) {
      return {
        status: 'arabic_verified',
        confidence: Number(Math.min(0.99, 0.78 + subRatio * 0.21).toFixed(2)),
        arabicCharCount: subCounts.ar,
        latinCharCount: subCounts.la,
        arabicRatio: Number(subRatio.toFixed(2)),
        extractionQuality,
        evidenceSummary: 'محتوى عربي موثّق نصياً (' + Math.round(subRatio * 100) + '% عربي من ' + (extractionQuality === 'full_text' ? 'النص الكامل' : 'الملخص') + ').'
      };
    }
    if (subRatio >= 0.25 && subRatio < 0.62) {
      return {
        status: 'multilingual',
        confidence: 0.82,
        arabicCharCount: subCounts.ar,
        latinCharCount: subCounts.la,
        arabicRatio: Number(subRatio.toFixed(2)),
        extractionQuality,
        evidenceSummary: 'محتوى متعدد اللغات (' + Math.round(subRatio * 100) + '% عربي مقابل ' + Math.round((1 - subRatio) * 100) + '% لاتيني).'
      };
    }
    if (subRatio < 0.15) {
      return {
        status: 'non_arabic',
        confidence: 0.94,
        arabicCharCount: subCounts.ar,
        latinCharCount: subCounts.la,
        arabicRatio: Number(subRatio.toFixed(2)),
        extractionQuality,
        evidenceSummary: 'النص الفعلي غير عربي (نسبة العربية ' + Math.round(subRatio * 100) + '% فقط).'
      };
    }
  }

  // Title-only fallback: NEVER mark as arabic_verified!
  if (allCounts.ar >= 12 && allCounts.ar / allCounts.total >= 0.65) {
    return {
      status: decl === 'ar' ? 'arabic_likely' : 'language_unverified',
      confidence: decl === 'ar' ? 0.64 : 0.42,
      arabicCharCount: allCounts.ar,
      latinCharCount: allCounts.la,
      arabicRatio: Number((allCounts.ar / allCounts.total).toFixed(2)),
      extractionQuality: 'title_only',
      evidenceSummary: decl === 'ar'
        ? 'عنوان عربي مع وسم لغة ar (يحتاج فحص النص الكامل للتحقق القاطع).'
        : 'عنوان عربي فقط دون ملخص أو نص كامل — غير موثّق اللغة.'
    };
  }

  if (decl && decl !== 'ar' && allCounts.la > allCounts.ar * 2) {
    return {
      status: 'non_arabic',
      confidence: 0.88,
      arabicCharCount: allCounts.ar,
      latinCharCount: allCounts.la,
      arabicRatio: Number((allCounts.ar / allCounts.total).toFixed(2)),
      extractionQuality,
      evidenceSummary: 'الوسم اللغوي (' + decl + ') والنص غير عربيين.'
    };
  }

  return {
    status: 'language_unverified',
    confidence: 0.3,
    arabicCharCount: allCounts.ar,
    latinCharCount: allCounts.la,
    arabicRatio: Number(ratio.toFixed(2)),
    extractionQuality,
    evidenceSummary: 'الأدلة النصية غير كافية للجزم بلغة الوثيقة.'
  };
}

/**
 * Mandatory Arabic-only eligibility gate (cannot be overridden by high semantic similarity!).
 */
export function passesStrictArabicGate(
  status: ArabicVerificationStatus,
  allowTranslations = true
): boolean {
  if (status === 'arabic_verified') return true;
  if (allowTranslations && status === 'arabic_translation') return true;
  return false;
}

/**
 * Reconstructs plain abstract string from OpenAlex abstract_inverted_index safely.
 */
export function reconstructOpenAlexAbstract(inv?: Record<string, number[]> | null): string {
  if (!inv || typeof inv !== 'object') return '';
  const pairs: Array<[number, string]> = [];
  Object.entries(inv).forEach(([word, positions]) => {
    if (!Array.isArray(positions)) return;
    positions.forEach((pos) => {
      if (typeof pos === 'number' && pos >= 0 && pos < 1500) {
        pairs.push([pos, word]);
      }
    });
  });
  pairs.sort((a, b) => a[0] - b[0]);
  return pairs.map((p) => p[1]).join(' ').trim();
}
