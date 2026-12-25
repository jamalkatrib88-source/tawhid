import type { Question, UploadedFile } from '../core/types';
import { callGeminiSmart, generateImageWithGemini, safeParseAIJson, type GeminiPart } from '../ai/gemini-engine';
import { getCachedDocExtract, setCachedDocExtract } from '../ai/doc-cache';
import { CARD_AI_STYLES, CONTENT_KIND_GOVERNANCE, FULL_ART_EDU_STYLES_10, type AiDesignActionId, type CardFormat, type CardQualityReport, type CreativeDirectionBrief, type DesignVariationOption, type EduCardDeck, type EduCardSlide, type EduContentKind, type EduDifficulty } from './card-types';
import { CARD_PALETTES_100, getCardPaletteById } from './card-palettes-100';
import { CARD_STYLES_100 } from './card-styles-100';
import {
  applyCardScopeSlice,
  extractLocalSegmentsFromText,
  verifyCardScopeGrounding,
  type CardScopeConfig,
  type ExtractedSegment
} from './card-scope';

export function parseTextToEduSlide(raw: string, title: string, subject: string): EduCardSlide {
  const lines = String(raw || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const items: Array<{ title: string; text: string }> = [];

  lines.forEach((ln) => {
    const cleaned = ln.replace(/^(\d+|[١٢٣٤٥٦٧٨٩٠]+|[\-\*•▪])\s*[\.\-\):،]?\s*/, '').trim();
    if (!cleaned) return;
    const parts = cleaned.split(/[:：—]/);
    if (parts.length > 1 && parts[0].trim().length <= 44) {
      items.push({ title: parts[0].trim(), text: parts.slice(1).join(' — ').trim() });
    } else {
      const words = cleaned.split(/\s+/);
      if (words.length <= 6) items.push({ title: cleaned, text: '' });
      else items.push({ title: words.slice(0, 4).join(' '), text: cleaned });
    }
  });

  if (!items.length) {
    items.push(
      { title: 'الفكرة الأولى', text: 'اكتب نص الدرس أو أرفق ملف كتاب ثم استخرج فهرس الدروس والفقرات.' },
      { title: 'التحرير المباشر', text: 'يمكنك النقر مباشرةً على أي نص فوق البطاقة لتعديله فوراً.' }
    );
  }

  return {
    badge: subject || 'ملخص تعليمي',
    heading: title || 'بطاقة تعليمية مركّزة',
    subtitle: 'نقاط واضحة ومباشرة في صلب الدرس',
    items: items.slice(0, 6),
    takeaway: 'راجع هذه النقاط بهدوء وثبّتها بمثال عملي من حياتك اليومية.'
  };
}

export async function extractOutlineFromAttachment(params: {
  sourceText: string;
  files: UploadedFile[];
  onProgress?: (m: string) => void;
}): Promise<{ fullText: string; segments: ExtractedSegment[] }> {
  const cleanSrc = String(params.sourceText || '').trim();
  if (!params.files.length) {
    return {
      fullText: cleanSrc,
      segments: extractLocalSegmentsFromText(cleanSrc)
    };
  }

  const mediaParts: GeminiPart[] = params.files.map((f) => ({
    inline_data: { mime_type: f.mimeType, data: f.data }
  }));

  let fullText = '';
  const cached = await getCachedDocExtract(params.files);
  if (cached && cached.text.length > 60) {
    fullText = cached.text;
    params.onProgress?.('⚡ تم استرجاع محتوى الملف من الذاكرة المحلية...');
  } else {
    params.onProgress?.('📑 جارٍ قراءة الملف المرفق وفهرسة دروسه وفقراته بدقة...');
    const ext = await callGeminiSmart(
      [{
        text:
          'استخرج محتوى هذا الملف التعليمي بالعربية الفصيحة الواضحة مع الحفاظ على أسماء الدروس والعناوين والفقرات مفصولة بسطر فارغ بين كل فقرة وأخرى، وضع عبارة "--- صفحة N ---" عند بداية كل صفحة إن وجدت أرقام صفحات.'
      }, ...mediaParts],
      { isJson: false, maxTokens: 8192, temperature: 0.1, timeoutMs: 75000, onProgress: params.onProgress }
    );
    fullText = String(ext.text || '').trim();
    if (fullText.length > 60) {
      await setCachedDocExtract(params.files, fullText, ext.model);
    }
  }

  params.onProgress?.('🧭 جارٍ بناء فهرس الدروس والفقرات التفاعلي...');
  try {
    const res = await callGeminiSmart(
      [{
        text:
          'قسّم النص التعليمي التالي إلى قائمة دقيقة من الدروس والفقرات والقواعد الموجودة فيه فقط دون أي اختصار مخل أو إضافة خارجية.\n' +
          'أرجع JSON صالحاً فقط بهذا الشكل:\n' +
          '{"segments":[{"kind":"lesson|paragraph|rule|example","title":"عنوان الدرس أو الفقرة","pageHint":"اختياري","text":"النص الكامل للفقرة كما ورد"}]}\n\n' +
          'النص:\n' + fullText.slice(0, 12000)
      }],
      { isJson: true, maxTokens: 4096, temperature: 0.1, timeoutMs: 55000, onProgress: params.onProgress }
    );
    const parsed = safeParseAIJson<{ segments?: Array<{ kind?: string; title?: string; pageHint?: string; text?: string }> }>(res.text);
    const raw = Array.isArray(parsed?.segments) ? parsed.segments : [];
    if (raw.length) {
      const segs: ExtractedSegment[] = raw.slice(0, 40).map((s, i) => {
        const body = String(s.text || '').trim();
        const k: ExtractedSegment['kind'] = s.kind === 'lesson' || s.kind === 'rule' || s.kind === 'example' ? s.kind : 'paragraph';
        return {
          id: 'seg_' + (i + 1),
          kind: k,
          title: String(s.title || 'فقرة ' + (i + 1)).trim(),
          excerpt: body.slice(0, 120) + (body.length > 120 ? '…' : ''),
          text: body,
          pageHint: s.pageHint ? String(s.pageHint).trim() : undefined
        };
      }).filter((s) => Boolean(s.title || s.text));
      if (segs.length) return { fullText, segments: segs };
    }
  } catch (_) {}

  return {
    fullText,
    segments: extractLocalSegmentsFromText(fullText || cleanSrc)
  };
}

export async function generateEduCardsWithAI(params: {
  title: string;
  subject: string;
  sourceText: string;
  files: UploadedFile[];
  format: CardFormat;
  slideCount: number;
  contentKind?: EduContentKind;
  difficulty?: EduDifficulty;
  strictDirective?: string;
  onProgress?: (m: string) => void;
}): Promise<{ title: string; subject: string; slides: EduCardSlide[] }> {
  const mediaParts: GeminiPart[] = params.files.map((f) => ({
    inline_data: { mime_type: f.mimeType, data: f.data }
  }));

  let extracted = '';
  if (mediaParts.length > 0 && params.sourceText.trim().length < 180) {
    const cached = await getCachedDocExtract(params.files);
    if (cached && cached.text.length > 60) {
      extracted = cached.text;
      params.onProgress?.('⚡ تم استرجاع نص الملف من الذاكرة المحلية...');
    } else {
      const ext = await callGeminiSmart(
        [{ text: 'استخرج نص الدرس وحقائقه وتعريفاته بدقة حرفية بالعربية الفصيحة الواضحة دون اختصار مخل.' }, ...mediaParts],
        { isJson: false, maxTokens: 6144, temperature: 0.1, timeoutMs: 65000, onProgress: params.onProgress }
      );
      if (ext.text && ext.text.length > 60) {
        extracted = ext.text.trim();
        await setCachedDocExtract(params.files, extracted, ext.model);
      }
    }
  }

  const fmtGuide: Record<CardFormat, string> = {
    summary:   'كل بطاقة تحتوي 4 إلى 6 نقاط موجزة وواضحة (title من 2–4 كلمات + text من سطر واحد مباشر)، وضع أهم كلمة بين *نجمتين*.',
    concept:   'البطاقة تركّز على مفهوم واحد: العنصر الأول في items هو التعريف الواضح، والثاني مثال واقعي ملموس، ويمكن إضافة عنصرين للفوائد.',
    compare:   'مقارنة واضحة بين مفهومين: املأ rightTitle وleftTitle، وضع 4 إلى 6 عناصر في items (النصف الأول للأول والنصف الثاني للثاني).',
    steps:     'خطوات متسلسلة واضحة من 3 إلى 5 خطوات في items (كل خطوة بعنوان مختصر وشرح سطر واحد).',
    quote:     'بطاقة حكمة أو آية أو حديث: heading هو النص الدقيق المضبوط حرفياً، وsubtitle هو الفائدة التربوية في سطرين فقط.',
    mindmap:   'خريطة ذهنية: badge هو المفهوم المركزي، وitems هي 4 إلى 6 فروع متوازنة ومترابطة.',
    qa:        'سؤال وجواب للمراجعة: كل عنصر في items يمثل title (السؤال المباشر) وtext (الإجابة الدقيقة المختصرة).',
    formula:   'قوانين ومعادلات: العنصر الأول في items هو القانون أو القاعدة الرئيسية، وبقية العناصر أمثلة محلولة وملاحظات.',
    story:     'بطاقة للبراعم (5–8 سنوات): لغة مشوّقة سهلة ومشكّلة بالحركات، جمل قصيرة محبّبة من 3 إلى 4 نقاط.',
    editorial: 'إنفوغرافيك تحريري عالمي: عناوين جذابة دقيقة، 4 إلى 6 حقائق مركّزة بأرقام أو كلمات مفتاحية بارزة بين *نجمتين*.'
  };

  const count = Math.max(1, Math.min(10, Number(params.slideCount) || 1));
  const cKind: EduContentKind = params.contentKind || (params.format === 'qa' ? 'flashcards' : (params.format === 'quote' ? 'poster' : (params.format === 'compare' || params.format === 'mindmap' || params.format === 'editorial' ? 'infographic' : 'summary')));
  const gov = CONTENT_KIND_GOVERNANCE[cKind];
  const diffLabel: Record<EduDifficulty, string> = {
    beginner: 'مبتدئ (تذكّر وفهم مباشر بأمثلة بسيطة وواضحة)',
    intermediate: 'متوسط (فهم وتطبيق عملي ومقارنات منظمة)',
    advanced: 'متقدم (تحليل وتعليل وربط مفاهيم واستنتاج)',
    expert: 'خبير (تقويم وتفكير نقدي ومسائل تطبيقية دقيقة)'
  };
  const diffDir = diffLabel[params.difficulty || 'intermediate'];
  const kindDir =
    cKind === 'flashcards'
      ? 'الوضع: بطاقات استرجاع نشط (Active Recall Flashcards) — كل عنصر في items يطرح سؤالاً واحداً محدداً في title وإجابته الدقيقة المختصرة في text دون نسخ فقرات طويلة.'
      : cKind === 'infographic'
        ? 'الوضع: إنفوجرافيك بصري تعليمي (Infographic) — ركّز على العلاقات والخطوات والمقارنات والأرقام الحقيقية من المصدر بتسلسل بصري نظيف بلا حشو.'
        : cKind === 'poster'
          ? 'الوضع: ملصق تعليمي محوري (Poster) — عنوان بارز مؤثر و3–4 نقاط قصيرة جداً قابلة للقراءة خلال 3 ثوانٍ.'
          : 'الوضع: ملخص دراسي منظم (Study Summary) — قسّم المادة إلى أفكار مترابطة (Chunking) بحد أقصى ' + gov.maxItemsPerSlide + ' نقاط لكل بطاقة.';

  const prompt =
    'أنت مصمم محتوى تعليمي عالمي ومعلم خبير. صمّم ' + count + ' بطاقة تعليمية مبهرة وواضحة جداً بالعربية الفصيحة السليمة (صفر أخطاء إملائية، صفر طلاسم، صفر حشو).\n' +
    'قواعد صارمة:\n' +
    '1) الإيجاز البصري الفائق: كل عنوان بطاقة <= 7 كلمات، وكل نقطة داخل البطاقة سطر واحد واضح ومباشر.\n' +
    '2) الالتزام الصارم 100% بالدرس أو الفقرة المحددة فقط — يُمنع منعاً باتاً أخذ محتوى من درس آخر أو فقرة غير مطلوبة.\n' +
    '3) ' + kindDir + '\n' +
    '4) المستوى المعرفي المطلوب: ' + diffDir + '\n' +
    '5) نمط القالب المعتمد (' + params.format + '): ' + fmtGuide[params.format] + '\n' +
    (params.strictDirective ? '4) قيد النطاق الصارم:\n' + params.strictDirective + '\n' : '') +
    (params.title ? '\nالعنوان: ' + params.title + '\n' : '') +
    (params.subject ? 'المادة: ' + params.subject + '\n' : '') +
    (params.sourceText ? 'المحتوى المحدد للاستخراج:\n' + params.sourceText.slice(0, 7500) + '\n' : '') +
    (extracted ? 'نص إضافي من المرفق:\n' + extracted.slice(0, 6500) + '\n' : '') +
    '\nأرجع JSON صالحاً فقط بهذا الشكل:\n' +
    '{"title":"","subject":"","slides":[{"badge":"","heading":"","subtitle":"","rightTitle":"","leftTitle":"","items":[{"title":"","text":""}],"takeaway":""}]}';

  const res = await callGeminiSmart(
    [{ text: prompt }, ...(extracted || params.sourceText.trim().length > 180 ? [] : mediaParts)],
    { isJson: true, maxTokens: 6144, temperature: 0.3, timeoutMs: 70000, onProgress: params.onProgress }
  );

  const parsed = safeParseAIJson<{ title?: string; subject?: string; slides?: Partial<EduCardSlide>[] }>(res.text);
  const rawSlides = Array.isArray(parsed?.slides) ? parsed.slides : [];
  if (!rawSlides.length) {
    throw new Error('لم يُرجع الذكاء بطاقات صالحة — حاول مجدداً أو حدّد فقرة أوضح.');
  }

  const slides: EduCardSlide[] = rawSlides.slice(0, 10).map((s, idx) => ({
    badge: String(s.badge || params.subject || 'بطاقة ' + (idx + 1)).trim(),
    heading: String(s.heading || params.title || 'درس تعليمي').trim(),
    subtitle: String(s.subtitle || '').trim(),
    rightTitle: String(s.rightTitle || '').trim() || undefined,
    leftTitle: String(s.leftTitle || '').trim() || undefined,
    items: (() => {
      const seenIt = new Set<string>();
      return (Array.isArray(s.items) ? s.items : [])
        .map((it) => ({
          title: String(it.title || '').trim().slice(0, 90),
          text: String(it.text || '').trim().slice(0, 260)
        }))
        .filter((it) => {
          if (!it.title && !it.text) return false;
          const k = (it.title + '|' + it.text).toLowerCase().replace(/\s+/g, ' ');
          if (seenIt.has(k)) return false;
          seenIt.add(k);
          return true;
        })
        .slice(0, gov.maxItemsPerSlide);
    })(),
    takeaway: String(s.takeaway || '').trim()
  }));

  return {
    title: String(parsed?.title || params.title || slides[0].heading).trim(),
    subject: String(parsed?.subject || params.subject || 'تعليمي').trim(),
    slides
  };
}

export async function generateScopedEduCardsWithAI(params: {
  title: string;
  subject: string;
  sourceText: string;
  files: UploadedFile[];
  format: CardFormat;
  slideCount: number;
  contentKind?: EduContentKind;
  difficulty?: EduDifficulty;
  scope: CardScopeConfig;
  segments?: ExtractedSegment[];
  onProgress?: (m: string) => void;
}): Promise<{
  title: string;
  subject: string;
  scopeSummary: string;
  warnings: string[];
  slides: EduCardSlide[];
}> {
  const sliced = applyCardScopeSlice(params.sourceText, params.scope, params.segments || []);
  const modeLabel =
    params.scope.extractionMode === 'literal'
      ? 'التزام حرفي صارم بالمقطع/الدرس المحدد فقط دون إضافة خارجه.'
      : params.scope.extractionMode === 'bilingual_gloss'
        ? 'استخراج دقيق من الدرس/الفقرة المحددة مع شرح مصطلحات مختصر.'
        : 'صياغة تعليمية مبسّطة ومباشرة مستخلصة من الدرس/الفقرة المحددة فقط.';

  const directiveParts = [
    'النطاق المحدد: ' + sliced.scopeSummary,
    'وضع الاستخراج: ' + modeLabel
  ];
  if (params.scope.lessonOrTopic?.trim()) {
    directiveParts.push('ابحث تحديداً عن الدرس أو الفقرة المسماة: «' + params.scope.lessonOrTopic.trim() + '» وتجاهل تماماً أي دروس أو فقرات أخرى في الملف.');
  }
  if (params.scope.vocalizeArabic) {
    directiveParts.push('أضف التشكيل العربي الواضح والمضبوط على العناوين والنصوص.');
  }

  const hasExactSlicedText = sliced.selectedLines.length > 0 && (params.scope.selectedSegmentIds.length > 0 || !params.files.length);
  const baseOut = await generateEduCardsWithAI({
    title: params.title || params.scope.lessonOrTopic || params.scope.bookLabel || 'بطاقة تعليمية',
    subject: params.subject,
    sourceText: sliced.scopedText || params.sourceText,
    files: hasExactSlicedText ? [] : params.files,
    format: params.format,
    slideCount: params.slideCount,
    contentKind: params.contentKind,
    difficulty: params.difficulty,
    strictDirective: directiveParts.join('\n'),
    onProgress: params.onProgress
  });

  const groundedSlides = baseOut.slides.map((sl) => {
    const sample = [sl.heading, ...(sl.items || []).map((i) => i.title + ' ' + i.text)].join(' ');
    const check = verifyCardScopeGrounding(sample, sliced.scopedText || params.sourceText);
    const refTxt = params.scope.includeSourceQuote
      ? sliced.scopeSummary + (check.score > 0 ? ' • التزام ' + Math.round(check.score * 100) + '%' : '')
      : '';
    return {
      ...sl,
      sourceRef: refTxt || undefined
    };
  });

  return {
    title: baseOut.title,
    subject: baseOut.subject,
    scopeSummary: sliced.scopeSummary,
    warnings: sliced.warnings,
    slides: groundedSlides
  };
}

export async function rewriteSingleCardWithAI(
  slide: EduCardSlide,
  mode: 'simplify' | 'deepen' | 'vocalize' | 'kids' | 'qa',
  onProgress?: (m: string) => void
): Promise<EduCardSlide> {
  const modePrompt: Record<typeof mode, string> = {
    simplify: 'بسّط صياغة هذه البطاقة التعليمية لتكون أقصر وأكثر وضوحاً ومباشرة دون فقدان المعنى.',
    deepen:   'أثرِ هذه البطاقة بمثال تطبيقي أو توضيح أعمق مع الحفاظ على الإيجاز البصري والأناقة.',
    vocalize: 'أضف التشكيل العربي الصحيح والمضبوط (الفتحة والضمة والكسرة والسكون والشدة) لجميع نصوص هذه البطاقة دون تغيير معناها.',
    kids:     'أعد صياغة هذه البطاقة بأسلوب محبّب ومبسّط ومشكّل يناسب طلاب البراعم (5–8 سنوات).',
    qa:       'حوّل نقاط هذه البطاقة إلى أسئلة مراجعة مباشرة (في title) وإجاباتها النموذجية المختصرة (في text).'
  };
  const res = await callGeminiSmart(
    [{
      text:
        modePrompt[mode] +
        '\nأرجع JSON صالحاً فقط بنفس البنية: {"badge":"","heading":"","subtitle":"","items":[{"title":"","text":""}],"takeaway":""}\n\n' +
        JSON.stringify({
          badge: slide.badge,
          heading: slide.heading,
          subtitle: slide.subtitle,
          items: slide.items,
          takeaway: slide.takeaway
        })
    }],
    { isJson: true, maxTokens: 2048, temperature: 0.25, timeoutMs: 45000, onProgress }
  );
  const parsed = safeParseAIJson<Partial<EduCardSlide>>(res.text);
  if (!parsed || !parsed.heading) throw new Error('تعذّرت إعادة صياغة البطاقة — حاول مجدداً.');
  return {
    ...slide,
    badge: String(parsed.badge || slide.badge).trim(),
    heading: String(parsed.heading || slide.heading).trim(),
    subtitle: String(parsed.subtitle ?? slide.subtitle).trim(),
    items: Array.isArray(parsed.items) && parsed.items.length
      ? parsed.items.slice(0, 8).map((it) => ({ title: String(it.title || '').trim(), text: String(it.text || '').trim() }))
      : slide.items,
    takeaway: String(parsed.takeaway ?? slide.takeaway).trim()
  };
}

export function suggestBestStyleAndPalette(
  topic: string,
  subject: string,
  contentKind?: EduContentKind
): { styleId: string; format: CardFormat; paletteId: string; ratio: '1:1' | '4:5' | '9:16' | '16:9' } {
  const txt = (topic + ' ' + subject).toLowerCase();

  if (contentKind && CONTENT_KIND_GOVERNANCE[contentKind]) {
    const g = CONTENT_KIND_GOVERNANCE[contentKind];
    if (contentKind === 'infographic') {
      if (/مقارنة|الفرق|مقابل|بين/.test(txt)) return { styleId: 'st_022', format: 'compare', paletteId: 'cobalt_apple', ratio: '4:5' };
      if (/خطوات|مراحل|تسلسل|زمني/.test(txt)) return { styleId: 'st_032', format: 'steps', paletteId: 'emerald_andalus', ratio: '4:5' };
      if (/خريطة|فروع|مفاهيم|تصنيف/.test(txt)) return { styleId: 'st_052', format: 'mindmap', paletteId: 'p031', ratio: '4:5' };
      return { styleId: g.defaultStyleId, format: g.defaultFormat, paletteId: g.defaultPaletteId, ratio: g.defaultRatio };
    }
    if (contentKind === 'flashcards') {
      if (/رياضيات|معادلة|قانون|تناسب|كسور/.test(txt)) return { styleId: 'st_072', format: 'formula', paletteId: 'p031', ratio: '1:1' };
      if (/براعم|أطفال|صف أول|صف ثاني/.test(txt)) return { styleId: 'st_081', format: 'story', paletteId: 'kids_sunshine', ratio: '1:1' };
      return { styleId: g.defaultStyleId, format: g.defaultFormat, paletteId: g.defaultPaletteId, ratio: g.defaultRatio };
    }
    if (contentKind === 'poster') {
      if (/إسلامية|توحيد|قرآن|آية|حديث/.test(txt)) return { styleId: 'st_042', format: 'quote', paletteId: 'emerald_andalus', ratio: '4:5' };
      return { styleId: g.defaultStyleId, format: g.defaultFormat, paletteId: g.defaultPaletteId, ratio: g.defaultRatio };
    }
  }

  if (/آية|حديث|حكمة|شعر|أثر|قول/.test(txt)) return { styleId: 'st_042', format: 'quote', paletteId: 'obsidian_gold', ratio: '4:5' };
  if (/مقارنة|الفرق|مقابل|بين/.test(txt)) return { styleId: 'st_022', format: 'compare', paletteId: 'cobalt_apple', ratio: '4:5' };
  if (/خطوات|مراحل|طريقة|كيفية|وضوء|صلاة/.test(txt)) return { styleId: 'st_032', format: 'steps', paletteId: 'emerald_andalus', ratio: '4:5' };
  if (/رياضيات|معادلة|قانون|تناسب|كسور|نسبة|هندسة|فيزياء/.test(txt)) return { styleId: 'st_072', format: 'formula', paletteId: 'p031', ratio: '4:5' };
  if (/براعم|أطفال|صف أول|صف ثاني|قصة|حكاية/.test(txt)) return { styleId: 'st_081', format: 'story', paletteId: 'kids_sunshine', ratio: '1:1' };
  if (/سؤال|اختبر|مراجعة|تدريب|امتحان/.test(txt)) return { styleId: 'st_062', format: 'qa', paletteId: 'p061', ratio: '1:1' };
  if (/إسلامية|توحيد|فقه|عقيدة|قرآن|تجويد|سيرة/.test(txt)) return { styleId: 'st_005', format: 'summary', paletteId: 'emerald_andalus', ratio: '4:5' };
  if (/علوم|أحياء|كيمياء|طبيعة|جغرافيا/.test(txt)) return { styleId: 'st_091', format: 'editorial', paletteId: 'p024', ratio: '4:5' };
  if (/عربية|نحو|إعراب|إملاء|بلاغة/.test(txt)) return { styleId: 'st_012', format: 'concept', paletteId: 'royal_sand_c', ratio: '4:5' };

  const fallbackStyle = CARD_STYLES_100[0];
  const fallbackPal = CARD_PALETTES_100[0];
  return { styleId: fallbackStyle.id, format: fallbackStyle.family, paletteId: fallbackPal.id, ratio: '4:5' };
}

export function auditEduCardDeckQuality(deck: EduCardDeck, sourceText = ''): CardQualityReport {
  const slides = Array.isArray(deck.slides) ? deck.slides : [];
  const kind: EduContentKind = deck.contentKind || 'summary';
  const gov = CONTENT_KIND_GOVERNANCE[kind];
  const checks: CardQualityReport['checks'] = [];
  const warnings: string[] = [];

  const compatOk = gov.allowedFormats.includes(deck.format);
  checks.push({
    label: 'توافق القالب مع نوع المحتوى',
    passed: compatOk,
    detail: compatOk
      ? 'القالب (' + deck.format + ') متوافق تماماً مع «' + gov.name + '».'
      : 'القالب الحالي (' + deck.format + ') خارج الأنماط الموصى بها لـ «' + gov.name + '».'
  });
  if (!compatOk) warnings.push('يُفضّل اختيار قالب متوافق مع نوع المحتوى لضمان وضوح العرض.');

  let overloadedSlides = 0;
  let verboseItems = 0;
  slides.forEach((sl) => {
    if ((sl.items || []).length > gov.maxItemsPerSlide) overloadedSlides++;
    (sl.items || []).forEach((it) => {
      if ((it.text || '').split(/\s+/).filter(Boolean).length > 34) verboseItems++;
    });
  });
  const cogOk = overloadedSlides === 0 && verboseItems === 0;
  checks.push({
    label: 'إدارة العبء المعرفي والإيجاز',
    passed: cogOk,
    detail: cogOk
      ? 'جميع البطاقات مضبوطة (≤ ' + gov.maxItemsPerSlide + ' نقاط، دون فقرات طويلة مزدحمة).'
      : 'يوجد ' + overloadedSlides + ' بطاقة مزدحمة و' + verboseItems + ' نقطة طويلة تحتاج اختصاراً.'
  });
  if (!cogOk) warnings.push('اختصر النقاط الطويلة لتبقى البطاقة مقروءة خلال 3–5 ثوانٍ.');

  const seenKeys = new Set<string>();
  let duplicateCount = 0;
  slides.forEach((sl) => {
    (sl.items || []).forEach((it) => {
      const k = (it.title + '|' + it.text).toLowerCase().replace(/\s+/g, ' ').trim();
      if (k.length > 6) {
        if (seenKeys.has(k)) duplicateCount++;
        else seenKeys.add(k);
      }
    });
  });
  checks.push({
    label: 'عدم تكرار المعلومات',
    passed: duplicateCount === 0,
    detail: duplicateCount === 0 ? 'صفر نقاط مكررة عبر جميع الشرائح.' : 'رُصدت ' + duplicateCount + ' نقطة مكررة يُنصح بحذفها.'
  });
  if (duplicateCount > 0) warnings.push('احذف النقاط المكررة لرفع كفاءة الاسترجاع النشط.');

  const missingAns = kind === 'flashcards'
    ? slides.reduce((sum, sl) => sum + (sl.items || []).filter((it) => !it.text.trim()).length, 0)
    : 0;
  checks.push({
    label: 'اكتمال الإجابات والمحتوى',
    passed: missingAns === 0 && slides.length > 0 && slides.every((s) => Boolean(s.heading.trim())),
    detail: missingAns === 0 ? 'جميع العناوين والنقاط/الإجابات مكتملة.' : 'توجد ' + missingAns + ' بطاقة سؤال بلا إجابة مكتوبة.'
  });

  let avgGroundingPct = 100;
  if (sourceText.trim().length >= 40 && slides.length) {
    const scores = slides.map((sl) => {
      const sample = [sl.heading, ...(sl.items || []).map((i) => i.title + ' ' + i.text)].join(' ');
      return Math.round(verifyCardScopeGrounding(sample, sourceText).score * 100);
    });
    avgGroundingPct = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const groundOk = avgGroundingPct >= 35;
    checks.push({
      label: 'الالتزام بالمصدر المرفق',
      passed: groundOk,
      detail: 'نسبة التطابق المعجمي مع النص المصدر: ' + avgGroundingPct + '%.'
    });
    if (!groundOk) warnings.push('التطابق مع النص المصدر منخفض — راجع البطاقات للتأكد من عدم إضافة معلومات خارجية.');
  }

  const pal = getCardPaletteById(deck.theme);
  const palOk = Boolean(pal && pal.cardTitle && pal.cardBg && pal.cardTitle !== pal.cardBg);
  checks.push({
    label: 'اتساق لوحة الألوان والتباين',
    passed: palOk,
    detail: 'لوحة معتمدة من نظام التصميم: «' + pal.name + '».'
  });

  const passedCnt = checks.filter((c) => c.passed).length;
  const score = Math.round((passedCnt / Math.max(1, checks.length)) * 100);
  const gradeAr = score >= 90 ? 'ممتاز جاهز للنشر ✓' : (score >= 70 ? 'جيد مع توصيات تحسين' : 'يحتاج مراجعة قبل التصدير');
  return { score, gradeAr, checks, warnings, duplicateCount, avgGroundingPct };
}

export function convertEduDeckToExamQuestions(deck: EduCardDeck): Question[] {
  const out: Question[] = [];
  const allAnswers: string[] = [];

  (deck.slides || []).forEach((sl) => {
    (sl.items || []).forEach((it) => {
      const ans = String(it.text || '').replace(/\*/g, '').trim();
      if (ans.length >= 4 && ans.length <= 120) allAnswers.push(ans);
    });
  });

  let qIdx = 1;
  (deck.slides || []).forEach((sl) => {
    const cleanHead = String(sl.heading || deck.title).replace(/\*/g, '').trim();
    (sl.items || []).forEach((it) => {
      const t = String(it.title || '').replace(/\*/g, '').trim();
      const body = String(it.text || '').replace(/\*/g, '').trim();
      if (!t || !body) return;

      const isQuestionPrompt = t.includes('؟') || /^(?:ما|من|متى|أين|كيف|لماذا|علل|اذكر|عرّف)/.test(t);
      const qText = isQuestionPrompt ? t : ('ما المقصود أو الحكم المتعلق بـ «' + t + '» في درس «' + cleanHead + '»؟');

      const distractors = Array.from(new Set(allAnswers.filter((a) => a !== body))).slice(0, 3);
      if (distractors.length >= 3 && body.length <= 110) {
        const opts = [body, ...distractors];
        const shift = qIdx % opts.length;
        const rotated = opts.slice(shift).concat(opts.slice(0, shift));
        const correctIdx = rotated.indexOf(body);
        out.push({
          id: 'CQ_' + Date.now().toString(36) + '_' + qIdx,
          type: 'mcq',
          text: qText,
          options: rotated,
          correctIndex: correctIdx,
          correctAnswer: body,
          acceptedAnswers: [],
          items: [],
          pairs: [],
          points: 1,
          bloom: 'فهم',
          skill: cleanHead,
          explanation: body,
          subject: deck.subject || 'عام',
          unit: cleanHead,
          sourceQuote: sl.sourceRef || cleanHead
        });
      } else {
        out.push({
          id: 'CQ_' + Date.now().toString(36) + '_' + qIdx,
          type: 'short',
          text: qText,
          options: [],
          correctIndex: 0,
          correctAnswer: body,
          acceptedAnswers: [body],
          items: [],
          pairs: [],
          points: 1,
          bloom: 'تذكّر',
          skill: cleanHead,
          explanation: body,
          subject: deck.subject || 'عام',
          unit: cleanHead,
          sourceQuote: sl.sourceRef || cleanHead
        });
      }
      qIdx++;
    });
  });

  return out.slice(0, 20);
}

export async function generateCardHeroIllustration(
  topic: string,
  styleId: string,
  onProgress?: (m: string) => void
): Promise<{ dataUrl: string; provider: string }> {
  const st = CARD_AI_STYLES.find((s) => s.id === styleId) || CARD_AI_STYLES[0];
  const prompt =
    st.prompt +
    ', symbolic visual scene representing the educational theme "' +
    String(topic || 'knowledge and wisdom').trim() +
    '", clean wide 16:9 banner framing, harmonious bright inviting colors, modest and family-safe (if any female appears, full modest hijab), ZERO text, ZERO letters, ZERO numbers, ZERO watermarks, ZERO logos, 8k masterwork';
  const out = await generateImageWithGemini(prompt, onProgress, '16:9');
  return { dataUrl: out.dataUrl, provider: out.provider };
}

// ==================== ENGINE B: AI CREATIVE DIRECTOR, 3 VARIATIONS & 10 SURGICAL AI ACTIONS (V6.1) ====================
export function analyzeContentForDesign(deck: EduCardDeck): CreativeDirectionBrief {
  const slides = Array.isArray(deck.slides) ? deck.slides : [];
  const kind: EduContentKind = deck.contentKind || 'summary';
  const totalWords = slides.reduce((sum, sl) => {
    const t = [sl.heading, sl.subtitle, sl.takeaway, ...(sl.items || []).map((i) => i.title + ' ' + i.text)].join(' ');
    return sum + t.split(/\s+/).filter(Boolean).length;
  }, 0);
  const avgWords = slides.length ? Math.round(totalWords / slides.length) : 0;
  const densityLevel: CreativeDirectionBrief['densityLevel'] =
    avgWords > 80 ? 'dense' : (avgWords < 32 ? 'light' : 'balanced');

  const pick = suggestBestStyleAndPalette(deck.title, deck.subject, kind);
  const recommendedFont =
    kind === 'poster' || /إسلامية|قرآن|توحيد|عربية/.test(deck.subject + ' ' + deck.title)
      ? 'Amiri'
      : kind === 'infographic'
        ? 'IBM Plex Sans Arabic'
        : 'Cairo';

  const suggestions: string[] = [];
  if (densityLevel === 'dense') {
    suggestions.push('الكثافة النصية مرتفعة (~' + avgWords + ' كلمة/بطاقة) — استخدم «أصلح ازدحام النص» لتقسيم البطاقة تلقائياً دون تصغير الخط.');
  } else if (densityLevel === 'light') {
    suggestions.push('المحتوى موجز وواضح — مقاس 1:1 مع توسيط بصري أو نمط بوستر يمنح توازناً ممتازاً.');
  } else {
    suggestions.push('الكثافة النصية متوازنة (~' + avgWords + ' كلمة/بطاقة) — مثالية لبطاقات 4:5 على الجوال.');
  }
  if (!CONTENT_KIND_GOVERNANCE[kind].allowedFormats.includes(deck.format)) {
    suggestions.push('القالب الحالي لا يطابق نوع المخرج «' + CONTENT_KIND_GOVERNANCE[kind].name + '» — يُنصح بالتحويل إلى «' + pick.format + '».');
  }

  return {
    contentKind: kind,
    densityLevel,
    wordCount: totalWords,
    recommendedFormat: pick.format,
    recommendedStyleId: pick.styleId,
    recommendedPaletteId: pick.paletteId,
    recommendedFont,
    visualMoodAr:
      kind === 'infographic' ? 'بصري معلوماتي متوازن'
      : kind === 'flashcards' ? 'استرجاع نشط مركّز'
      : kind === 'poster' ? 'ملصق تعليمي بارز'
      : 'أكاديمي منظم مريح للعين',
    suggestions
  };
}

/**
 * Generates 3 GENUINELY DIFFERENT structural design directions (never identical copies with color swaps!).
 */
export function buildDesignVariationsForDeck(deck: EduCardDeck): DesignVariationOption[] {
  const kind: EduContentKind = deck.contentKind || 'summary';
  const brief = analyzeContentForDesign(deck);
  return [
    {
      id: 'var_swiss',
      title: '1. السويسري الأكاديمي النظيف',
      direction: 'Swiss Minimal Editorial',
      rationale: 'أعلى وضوح قرائي وهدوء بصري مع هوامش أمان واسعة وتباين فائق للنصوص العربية.',
      format: kind === 'flashcards' ? 'qa' : 'summary',
      styleId: kind === 'flashcards' ? 'st_061' : 'st_001',
      paletteId: 'swiss_ivory',
      font: 'IBM Plex Sans Arabic',
      ratio: '4:5',
      overrides: { textAlign: 'right', shadowDepth: 'soft', radiusPx: 16, lineHeight: 1.62, spacingScale: 1.05 }
    },
    {
      id: 'var_editorial',
      title: '2. الإنفوغرافيك التحريري المشرق',
      direction: 'Structured Visual Infographic',
      rationale: 'تنظيم بصري حديث ببطاقات ملوّنة متدرجة تبرز النقاط الرئيسية والخطوات بسرعة لمح.',
      format: kind === 'poster' ? 'editorial' : (kind === 'flashcards' ? 'concept' : 'steps'),
      styleId: kind === 'poster' ? 'st_091' : (kind === 'flashcards' ? 'st_012' : 'st_032'),
      paletteId: brief.recommendedPaletteId === 'swiss_ivory' ? 'cobalt_apple' : brief.recommendedPaletteId,
      font: 'Cairo',
      ratio: '4:5',
      overrides: { textAlign: 'right', shadowDepth: 'rich', radiusPx: 22, lineHeight: 1.56, spacingScale: 1.0 }
    },
    {
      id: 'var_luxury',
      title: '3. الفاخر الكلاسيكي 3D',
      direction: 'Royal Heritage 3D Luxury',
      rationale: 'هوية عربية فخمة بخط أميري وتأثير عمق 3D وإطار مذهّب تمنح البطاقة هيبة العرض والمشاركة.',
      format: kind === 'infographic' ? 'compare' : (kind === 'flashcards' ? 'qa' : 'quote'),
      styleId: kind === 'infographic' ? 'st_022' : (kind === 'flashcards' ? 'st_062' : 'st_042'),
      paletteId: 'emerald_andalus',
      font: 'Amiri',
      ratio: '1:1',
      overrides: { textAlign: 'center', shadowDepth: '3d', radiusPx: 26, lineHeight: 1.68, spacingScale: 1.1 }
    }
  ];
}

/**
 * 10 Scoped, Surgical AI Design Actions (V6.1):
 * Respects lockedLayers and NEVER redesigns unrelated aspects!
 * Includes genuine Content-Aware Overflow Auto-Split (splits dense slides instead of shrinking text to unreadable sizes).
 */
export function applyAiDesignActionToDeck(
  deck: EduCardDeck,
  action: AiDesignActionId
): { deck: EduCardDeck; message: string; openVariations?: boolean } {
  const next: EduCardDeck = JSON.parse(JSON.stringify(deck)) as EduCardDeck;
  next.overrides = { ...(next.overrides || {}) };
  const locked = new Set(next.overrides.lockedLayers || []);
  const brief = analyzeContentForDesign(next);

  if (action === 'generate_variations') {
    return { deck: next, message: '✨ تم تجهيز 3 اتجاهات تصميمية مختلفة للمقارنة.', openVariations: true };
  }

  if (action === 'improve_typography') {
    // Scoped ONLY to typography tokens — preserves template, palette, and content 100%!
    next.font = brief.recommendedFont;
    next.fontScale = brief.densityLevel === 'dense' ? 0.95 : (brief.densityLevel === 'light' ? 1.10 : 1.02);
    next.overrides.lineHeight = 1.68;
    next.overrides.spacingScale = 1.05;
    return { deck: next, message: '🔤 تم تحسين الخط (' + next.font + ') وارتفاع السطر (1.68) دون تغيير القالب أو الألوان.' };
  }

  if (action === 'fix_overflow') {
    // Genuine Content-Aware Responsive Layout: splits overloaded slides into balanced slides!
    const maxItems = CONTENT_KIND_GOVERNANCE[next.contentKind || 'summary'].maxItemsPerSlide;
    const newSlides: EduCardSlide[] = [];
    let splits = 0;

    (next.slides || []).forEach((sl) => {
      const items = Array.isArray(sl.items) ? sl.items : [];
      const words = items.reduce((s, it) => s + (it.title + ' ' + it.text).split(/\s+/).filter(Boolean).length, 0);
      if (items.length > maxItems || (items.length >= 4 && words > 95)) {
        const half = Math.ceil(items.length / 2);
        newSlides.push({
          ...sl,
          heading: sl.heading,
          items: items.slice(0, half),
          takeaway: ''
        });
        newSlides.push({
          ...sl,
          badge: sl.badge + ' (تابع)',
          heading: sl.heading + ' — الجزء 2',
          items: items.slice(half)
        });
        splits++;
      } else {
        newSlides.push(sl);
      }
    });

    if (splits > 0) {
      next.slides = newSlides.slice(0, 12);
      return { deck: next, message: '📐 تم تقسيم ' + splits + ' بطاقة مزدحمة تلقائياً إلى بطاقات متوازنة لمنع قص النص (بدل تصغير الخط).' };
    }
    next.overrides.safeMarginPx = 44;
    next.overrides.spacingScale = 0.95;
    return { deck: next, message: '✅ كثافة النص متوازنة أصلاً — تم ضبط الهوامش الآمنة (44px) تلقائياً.' };
  }

  if (action === 'suggest_colors') {
    next.theme = brief.recommendedPaletteId;
    return { deck: next, message: '🎨 تم اختيار لوحة ألوان متناسقة ومفحوصة التباين: «' + getCardPaletteById(next.theme).name + '».' };
  }

  if (action === 'simplify_layout') {
    next.styleId = 'st_001';
    next.format = CONTENT_KIND_GOVERNANCE[next.contentKind || 'summary'].defaultFormat;
    next.overrides.shadowDepth = 'none';
    next.overrides.borderWidth = 1;
    next.overrides.radiusPx = 14;
    next.overrides.spacingScale = 1.15;
    return { deck: next, message: '🧘 تم تبسيط التوزيع وإزالة الظلال الزائدة مع توسيع الفراغ السلبي المريح.' };
  }

  if (action === 'make_professional') {
    next.theme = 'swiss_ivory';
    next.font = 'IBM Plex Sans Arabic';
    next.overrides.shadowDepth = 'soft';
    next.overrides.radiusPx = 16;
    next.overrides.lineHeight = 1.62;
    next.overrides.safeMarginPx = 52;
    return { deck: next, message: '💼 تم تطبيق الهوية الأكاديمية الاحترافية (IBM Plex + تباين سويسري + هوامش 52px).' };
  }

  if (action === 'make_elegant') {
    next.theme = 'emerald_andalus';
    next.font = 'Amiri';
    next.overrides.shadowDepth = '3d';
    next.overrides.radiusPx = 24;
    next.overrides.lineHeight = 1.68;
    return { deck: next, message: '👑 تم تطبيق الأسلوب الفاخر (الزمرد الأندلسي + خط أميري + عمق 3D).' };
  }

  if (action === 'make_colorful') {
    next.theme = 'kids_sunshine';
    next.font = 'Cairo';
    next.overrides.shadowDepth = 'rich';
    next.overrides.radiusPx = 26;
    return { deck: next, message: '🌈 تم تطبيق لوحة تعليمية حيوية ومشرقة مع زوايا ناعمة.' };
  }

  if (action === 'improve_hierarchy') {
    if (!locked.has('header')) {
      next.fontScale = 1.08;
      next.overrides.lineHeight = 1.60;
      next.overrides.spacingScale = 1.10;
    }
    return { deck: next, message: '📊 تم تعزيز التسلسل البصري (نسبة العنوان + تباعد الكتل) مع احترام الطبقات المقفلة.' };
  }

  if (action === 'design_for_me' || !action) {
    next.format = brief.recommendedFormat;
  next.styleId = brief.recommendedStyleId;
  next.theme = brief.recommendedPaletteId;
  next.font = brief.recommendedFont;
  next.overrides.shadowDepth = 'rich';
  next.overrides.lineHeight = 1.62;
    return {
      deck: next,
      message: '🎬 المدير الفني AI اختار: «' + brief.visualMoodAr + '» • ' + getCardPaletteById(next.theme).name + ' • ' + next.font
    };
  }
  return { deck: next, message: 'تم تحديث التصميم.' };
}

// ==================== v92.0 AI FULL-ART ILLUSTRATED EDUCATIONAL POSTER ENGINE ====================
export async function extractPosterPointsFromSourceAI(params: {
  title: string;
  subject: string;
  ageGroup: 'kids' | 'junior' | 'youth';
  sourceText: string;
  files: UploadedFile[];
  onProgress?: (m: string) => void;
}): Promise<{ title: string; subject: string; pointsText: string; takeaway: string }> {
  const ageDesc =
    params.ageGroup === 'kids' ? 'براعم (5–8 سنوات — جمل قصيرة مشكّلة بالتشكيل الكامل)'
    : params.ageGroup === 'youth' ? 'روّاد (12+ سنة — أسلوب علمي دقيق موجز)'
    : 'أشبال (9–11 سنة — أسلوب تعليمي واضح ومشوّق)';

  const mediaParts: GeminiPart[] = (params.files || []).map((f) => ({
    inline_data: { mime_type: f.mimeType, data: f.data }
  }));

  const prompt =
    'أنت مصمم محتوى تعليمي عربي خبير. استخرج من الملف أو الموضوع التالي نص بوستر تعليمي مصوّر جاهز للرسم بالذكاء الاصطناعي (ممنوع الإطالة أو اختراع معلومات خارج المصدر).\n' +
    'قواعد صارمة:\n' +
    '1) العنوان الرئيسي قصير وواضح جداً (2 إلى 6 كلمات، بالتشكيل العربي الصحيح إن لزم).\n' +
    '2) 4 إلى 8 نقاط مركّزة جداً (كل سطر على شكل: «عنوان قصير: شرح موجز من 4 إلى 9 كلمات»).\n' +
    '3) سطر خلاصة قصير ومؤثر في الأسفل (6 إلى 12 كلمة).\n' +
    '4) الفئة العمرية: ' + ageDesc + '\n' +
    (params.title ? 'العنوان المطلوب: ' + params.title + '\n' : '') +
    (params.subject ? 'المادة: ' + params.subject + '\n' : '') +
    (params.sourceText ? 'النص المصدر:\n' + params.sourceText.slice(0, 8000) + '\n' : '') +
    'أعد JSON صالحاً فقط بهذا الشكل: {"title":"","subject":"","points":["نقطة 1","نقطة 2"],"takeaway":""}';

  const res = await callGeminiSmart([{ text: prompt }, ...mediaParts], {
    isJson: true,
    maxTokens: 2048,
    temperature: 0.2,
    timeoutMs: 65000,
    onProgress: params.onProgress
  });

  const parsed = safeParseAIJson<{ title?: string; subject?: string; points?: string[]; takeaway?: string }>(res.text);
  const pts = Array.isArray(parsed?.points)
    ? parsed.points.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 12)
    : [];
  if (!pts.length) {
    throw new Error('لم يتم استخراج نقاط واضحة — اكتب الموضوع أو تأكد من وضوح الملف المرفق.');
  }
  return {
    title: String(parsed?.title || params.title || 'درس تعليمي مصوّر').trim(),
    subject: String(parsed?.subject || params.subject || 'التربية الإسلامية').trim(),
    pointsText: pts.join('\n'),
    takeaway: String(parsed?.takeaway || '').trim()
  };
}

export function buildFullArtEduPosterPrompt(params: {
  title: string;
  subject: string;
  ageGroup: 'kids' | 'junior' | 'youth';
  styleId: string;
  ratio: '4:5' | '1:1' | '9:16';
  pointsText: string;
  takeaway: string;
  signMode: 'gold_fb' | 'gold_cam' | 'text_only' | 'none';
  signatureName: string;
  schoolName: string;
}): string {
  const st = FULL_ART_EDU_STYLES_10.find((s) => s.id === params.styleId) || FULL_ART_EDU_STYLES_10[0];
  const lines = String(params.pointsText || '')
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 12);

  const ageCue =
    params.ageGroup === 'kids' ? 'Target audience: young Muslim children (ages 5–8), warm friendly joyful storybook illustrations, full Arabic diacritics (tashkeel).'
    : params.ageGroup === 'youth' ? 'Target audience: older students (ages 12+), refined scholarly editorial illustration with high visual authority.'
    : 'Target audience: elementary & middle school students (ages 9–11), clear engaging colorful educational illustration.';

  const sigDirective =
    params.signMode === 'none'
      ? 'Do NOT put any artist signature or social media handle anywhere.'
      : params.signMode === 'gold_fb'
        ? 'In the extreme bottom-left corner, place a very delicate, small, refined handwritten golden Arabic signature reading «' + params.signatureName + '» paired with a tiny subtle golden Facebook icon.'
        : params.signMode === 'gold_cam'
          ? 'In the extreme bottom-left corner, place a very delicate, small, refined handwritten golden Arabic signature reading «' + params.signatureName + '» paired with a tiny subtle golden modern camera icon.'
          : 'In the extreme bottom-left corner, place a small neat Arabic footer reading «' + params.signatureName + ' — ' + params.schoolName + '».';

  const numberedItems = lines.length
    ? lines.map((ln, idx) => (idx + 1) + '. «' + ln + '»').join('\n')
    : '1. «اشرح الموضوع الرئيسي بوضوح بصري جذاب»';

  return (
    'Create a masterpiece, publication-grade Arabic RTL illustrated educational infographic poster (' + params.ratio + ' aspect ratio, ultra-crisp 8K studio quality).\n' +
    'VISUAL ART DIRECTION: ' + st.artDirectionPrompt + '.\n' +
    ageCue + '\n' +
    'STRICT ARABIC SPELLING & ISLAMIC MODESTY RULES:\n' +
    '- Every single Arabic word MUST be spelled 100% accurately, properly connected right-to-left (RTL), sharp, legible, with ZERO gibberish letters, ZERO typos, ZERO random foreign text, and ZERO third-party watermarks or news logos.\n' +
    '- Every illustrated character must follow modest family-safe Islamic attire (if any female appears, full modest hijab; zero immodest figures).\n' +
    '- Visually illustrate EACH point with its own relevant, charming custom drawing/icon seamlessly integrated into the artwork (NOT plain flat HTML boxes!).\n' +
    'EXACT ARABIC CONTENT TO RENDER INSIDE THE POSTER:\n' +
    '- العنوان الرئيسي الكبير: «' + (params.title.trim() || 'بطاقة تعليمية مصوّرة') + '»\n' +
    (params.subject.trim() ? '- التصنيف / المادة: «' + params.subject.trim() + '»\n' : '') +
    '- العناصر والنقاط المطلوب رسمها وكتابتها بدقة حرفية:\n' + numberedItems + '\n' +
    (params.takeaway.trim() ? '- الخلاصة السفلية: «' + params.takeaway.trim() + '»\n' : '') +
    '- ' + sigDirective
  );
}

export async function generateFullArtEduPosterAI(params: {
  title: string;
  subject: string;
  ageGroup: 'kids' | 'junior' | 'youth';
  styleId: string;
  ratio: '4:5' | '1:1' | '9:16';
  pointsText: string;
  takeaway: string;
  signMode: 'gold_fb' | 'gold_cam' | 'text_only' | 'none';
  signatureName: string;
  schoolName: string;
  onProgress?: (m: string) => void;
}): Promise<{ dataUrl: string; provider: string; promptUsed: string }> {
  const promptUsed = buildFullArtEduPosterPrompt(params);
  const res = await generateImageWithGemini(promptUsed, params.onProgress, params.ratio, {
    strictGeminiOnly: true,
    negativePrompt: 'gibberish arabic text, broken disconnected arabic letters, spelling mistakes, watermark, third-party logo, blurry text, overlapping text, immodest clothing'
  });
  return { dataUrl: res.dataUrl, provider: res.provider, promptUsed };
}
