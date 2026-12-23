import type { UploadedFile } from '../core/types';
import { callGeminiSmart, generateImageWithGemini, safeParseAIJson, type GeminiPart } from '../ai/gemini-engine';
import { getCachedDocExtract, setCachedDocExtract } from '../ai/doc-cache';
import { CARD_AI_STYLES, type CardFormat, type EduCardSlide } from './card-types';
import { CARD_PALETTES_100 } from './card-palettes-100';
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
  const prompt =
    'أنت مصمم محتوى تعليمي عالمي ومعلم خبير. صمّم ' + count + ' بطاقة تعليمية مبهرة وواضحة جداً بالعربية الفصيحة السليمة (صفر أخطاء إملائية، صفر طلاسم، صفر حشو).\n' +
    'قواعد صارمة:\n' +
    '1) الإيجاز البصري الفائق: كل عنوان بطاقة <= 7 كلمات، وكل نقطة داخل البطاقة سطر واحد واضح ومباشر.\n' +
    '2) الالتزام الصارم 100% بالدرس أو الفقرة المحددة فقط — يُمنع منعاً باتاً أخذ محتوى من درس آخر أو فقرة غير مطلوبة.\n' +
    '3) نمط البطاقة المطلوب (' + params.format + '): ' + fmtGuide[params.format] + '\n' +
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
    items: Array.isArray(s.items)
      ? s.items.slice(0, 8).map((it) => ({
          title: String(it.title || '').trim(),
          text: String(it.text || '').trim()
        })).filter((it) => Boolean(it.title || it.text))
      : [],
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

export function suggestBestStyleAndPalette(topic: string, subject: string): { styleId: string; format: CardFormat; paletteId: string } {
  const txt = (topic + ' ' + subject).toLowerCase();
  if (/آية|حديث|حكمة|شعر|أثر|قول/.test(txt)) {
    return { styleId: 'st_042', format: 'quote', paletteId: 'obsidian_gold' };
  }
  if (/مقارنة|الفرق|مقابل|بين/.test(txt)) {
    return { styleId: 'st_022', format: 'compare', paletteId: 'cobalt_apple' };
  }
  if (/خطوات|مراحل|طريقة|كيفية|وضوء|صلاة/.test(txt)) {
    return { styleId: 'st_032', format: 'steps', paletteId: 'emerald_andalus' };
  }
  if (/رياضيات|معادلة|قانون|تناسب|كسور|نسبة|هندسة|فيزياء/.test(txt)) {
    return { styleId: 'st_072', format: 'formula', paletteId: 'p031' };
  }
  if (/براعم|أطفال|صف أول|صف ثاني|قصة|حكاية/.test(txt)) {
    return { styleId: 'st_081', format: 'story', paletteId: 'kids_sunshine' };
  }
  if (/سؤال|اختبر|مراجعة|تدريب|امتحان/.test(txt)) {
    return { styleId: 'st_062', format: 'qa', paletteId: 'p061' };
  }
  if (/إسلامية|توحيد|فقه|عقيدة|قرآن|تجويد|سيرة/.test(txt)) {
    return { styleId: 'st_005', format: 'summary', paletteId: 'emerald_andalus' };
  }
  const st = CARD_STYLES_100[Math.floor(Math.random() * 20)];
  const pal = CARD_PALETTES_100[Math.floor(Math.random() * 30)];
  return { styleId: st.id, format: st.family, paletteId: pal.id };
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
