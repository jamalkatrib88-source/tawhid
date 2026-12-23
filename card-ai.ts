import type { UploadedFile } from '../core/types';
import { callGeminiSmart, generateImageWithGemini, safeParseAIJson, type GeminiPart } from '../ai/gemini-engine';
import { getCachedDocExtract, setCachedDocExtract } from '../ai/doc-cache';
import { CARD_AI_STYLES, type CardFormat, type EduCardSlide } from './card-types';

/**
 * Instant local smart parser (10ms, works 100% offline with zero API calls!)
 */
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
      { title: 'الفكرة الأولى', text: 'اكتب نص الدرس أو اضغط «توليد بالذكاء» لتنظيمه في بطاقات تعليمية احترافية.' },
      { title: 'التطبيق العملي', text: 'يمكنك النقر مباشرةً على أي نص فوق البطاقة لتعديله فوراً.' }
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

export async function generateEduCardsWithAI(params: {
  title: string;
  subject: string;
  sourceText: string;
  files: UploadedFile[];
  format: CardFormat;
  slideCount: number;
  onProgress?: (m: string) => void;
}): Promise<{ title: string; subject: string; slides: EduCardSlide[] }> {
  const mediaParts: GeminiPart[] = params.files.map((f) => ({
    inline_data: { mime_type: f.mimeType, data: f.data }
  }));

  let extracted = '';
  if (mediaParts.length > 0) {
    const cached = await getCachedDocExtract(params.files);
    if (cached && cached.text.length > 60) {
      extracted = cached.text;
      params.onProgress?.('⚡ تم استرجاع نص الدرس من الذاكرة المحلية فوراً...');
    } else {
      const ext = await callGeminiSmart(
        [{ text: 'استخرج نص الدرس وحقائقه وتعريفاته بدقة حرفية بالعربية الفصيحة الواضحة دون اختصار مخل.' }, ...mediaParts],
        { isJson: false, maxTokens: 4096, temperature: 0.1, timeoutMs: 65000, onProgress: params.onProgress }
      );
      if (ext.text && ext.text.length > 60) {
        extracted = ext.text.trim();
        await setCachedDocExtract(params.files, extracted, ext.model);
      }
    }
  }

  const fmtGuide: Record<CardFormat, string> = {
    summary: 'كل شريحة تحتوي 4 إلى 6 نقاط موجزة وواضحة (title من 2–4 كلمات + text من سطر واحد مباشر)، يمكنك وضع أهم كلمة بين *نجمتين* لإبرازها.',
    concept: 'البطاقة تركّز على مفهوم واحد: العنصر الأول في items هو التعريف الواضح المباشر، والعنصر الثاني هو مثال واقعي ملموس، ويمكن إضافة عنصرين للفوائد.',
    compare: 'مقارنة واضحة بين مفهومين: املأ rightTitle (اسم الأول) وleftTitle (اسم الثاني)، وضع 4 إلى 6 عناصر في items (النصف الأول للأول والنصف الثاني للثاني).',
    steps: 'خطوات متسلسلة واضحة من 3 إلى 5 خطوات في items (كل خطوة بعنوان مختصر وشرح سطر واحد).',
    quote: 'بطاقة حكمة أو آية أو حديث: heading هو النص الدقيق المضبوط حرفياً، وsubtitle هو الفائدة التربوية في سطرين فقط.'
  };

  const count = Math.max(1, Math.min(6, Number(params.slideCount) || 1));
  const prompt =
    'أنت مصمم محتوى تعليمي عالمي ومعلم خبير. صمّم ' + count + ' بطاقة تعليمية مبهرة وواضحة جداً بالعربية الفصيحة السليمة (صفر أخطاء إملائية، صفر طلاسم، صفر فلسفة أو حشو).\n' +
    'قواعد صارمة:\n' +
    '1) الإيجاز البصري الفائق: كل عنوان بطاقة <= 6 كلمات، وكل نقطة داخل البطاقة سطر واحد واضح ومباشر.\n' +
    '2) الالتزام التام بصلب المادة والكتاب دون تحريف أي آية أو مصطلح علمي.\n' +
    '3) نمط البطاقة المطلوب (' + params.format + '): ' + fmtGuide[params.format] + '\n\n' +
    (params.title ? 'العنوان: ' + params.title + '\n' : '') +
    (params.subject ? 'المادة: ' + params.subject + '\n' : '') +
    (extracted ? 'نص المرفق:\n' + extracted.slice(0, 6000) + '\n' : '') +
    (params.sourceText ? 'نص الدرس:\n' + params.sourceText.slice(0, 4000) + '\n' : '') +
    '\nأرجع JSON صالحاً فقط بهذا الشكل:\n' +
    '{"title":"","subject":"","slides":[{"badge":"","heading":"","subtitle":"","rightTitle":"","leftTitle":"","items":[{"title":"","text":""}],"takeaway":""}]}';

  const res = await callGeminiSmart(
    [{ text: prompt }, ...(extracted ? [] : mediaParts)],
    { isJson: true, maxTokens: 4096, temperature: 0.35, timeoutMs: 65000, onProgress: params.onProgress }
  );

  const parsed = safeParseAIJson<{ title?: string; subject?: string; slides?: Partial<EduCardSlide>[] }>(res.text);
  const rawSlides = Array.isArray(parsed?.slides) ? parsed.slides : [];
  if (!rawSlides.length) {
    throw new Error('لم يُرجع الذكاء بطاقات صالحة — حاول مجدداً أو اكتب ملخصاً أوضح.');
  }

  const slides: EduCardSlide[] = rawSlides.slice(0, 6).map((s, idx) => ({
    badge: String(s.badge || params.subject || 'بطاقة ' + (idx + 1)).trim(),
    heading: String(s.heading || params.title || 'درس تعليمي').trim(),
    subtitle: String(s.subtitle || '').trim(),
    rightTitle: String(s.rightTitle || '').trim() || undefined,
    leftTitle: String(s.leftTitle || '').trim() || undefined,
    items: Array.isArray(s.items)
      ? s.items.slice(0, 8).map((it) => ({
          title: String(it.title || '').trim(),
          text: String(it.text || '').trim()
        })).filter((it) => it.title || it.text)
      : [],
    takeaway: String(s.takeaway || '').trim()
  }));

  return {
    title: String(parsed?.title || params.title || slides[0].heading).trim(),
    subject: String(parsed?.subject || params.subject || 'تعليمي').trim(),
    slides
  };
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


import { applyCardScopeSlice, verifyCardScopeGrounding, type CardScopeConfig } from './card-scope';

export async function generateScopedEduCardsWithAI(params: {
  title: string;
  subject: string;
  sourceText: string;
  files: UploadedFile[];
  format: CardFormat;
  slideCount: number;
  scope: CardScopeConfig;
  onProgress?: (m: string) => void;
}): Promise<{
  title: string;
  subject: string;
  scopeSummary: string;
  warnings: string[];
  slides: EduCardSlide[];
}> {
  const sliced = applyCardScopeSlice(params.sourceText, params.scope);
  const modeLabel =
    params.scope.extractionMode === 'literal'
      ? 'التزام حرفي صارم بالنطاق المحدد فقط دون إضافة خارج السطور.'
      : params.scope.extractionMode === 'bilingual_gloss'
        ? 'استخراج دقيق من النطاق مع شرح مصطلحات مختصر.'
        : 'صياغة تعليمية مبسّطة ومباشرة مستخلصة من النطاق المحدد فقط.';

  const scopedParams = {
    ...params,
    title: params.title || params.scope.bookLabel || 'بطاقة نطاق محدد',
    sourceText:
      `النطاق المحدد: ${sliced.scopeSummary}\n` +
      `وضع الاستخراج: ${modeLabel}\n` +
      (params.scope.vocalizeArabic ? 'أضف التشكيل العربي الواضح على العناوين والنصوص.\n' : '') +
      `المحتوى المقتطع:\n${sliced.scopedText || params.sourceText}`
  };

  const baseOut = await generateEduCardsWithAI(scopedParams);
  const groundedSlides = baseOut.slides.map((sl) => {
    const sample = [sl.heading, ...(sl.items || []).map((i) => i.title + ' ' + i.text)].join(' ');
    const check = verifyCardScopeGrounding(sample, sliced.scopedText || params.sourceText);
    const note = params.scope.includeSourceQuote
      ? `${sliced.scopeSummary} • دقة الالتزام: ${Math.round(check.score * 100)}%`
      : '';
    return {
      ...sl,
      subtitle: sl.subtitle || note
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
