import type { UploadedFile } from '../core/types';
import { callGeminiSmart, generateImageWithGemini, safeParseAIJson, type GeminiPart } from '../ai/gemini-engine';
import { getCachedDocExtract, setCachedDocExtract } from '../ai/doc-cache';
import { CARD_AI_STYLES, type CardFormat, type EduCardSlide } from './card-types';
import { applyCardScopeSlice, extractLocalSegmentsFromText, type CardScopeConfig, type ExtractedSegment } from './card-scope';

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
    quote: 'بطاقة حكمة أو آية أو حديث: heading هو النص الدقيق المضبوط حرفياً، وsubtitle هو الفائدة التربوية في سطرين فقط.',
    qa: 'بطاقة سؤال وجواب: من 2 إلى 4 أسئلة مركّزة في items (title هو السؤال المختصر، وtext هو الإجابة النموذجية الدقيقة).',
    formula: 'بطاقة قانون ومثال: العنصر الأول في items هو القانون أو القاعدة الرئيسية، والبقية أمثلة محلولة مختصرة.',
    story: 'بطاقة براعم مصوّرة للصغار: 3 إلى 4 نقاط قصيرة جداً ومحبّبة ومشكّلة بالتشكيل الصحيح.'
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

// ==================== v70.0 STAGE 5: FILE OUTLINE EXTRACTOR, SCOPED FILE EXTRACTION & SINGLE-CARD REWRITE ====================
export async function extractOutlineFromAttachment(params: {
  sourceText: string;
  files: UploadedFile[];
  onProgress?: (m: string) => void;
}): Promise<{ fullText: string; segments: ExtractedSegment[] }> {
  const src = String(params.sourceText || '').trim();
  if (!params.files.length) {
    const segs = extractLocalSegmentsFromText(src);
    if (!segs.length) throw new Error('النص قصير جداً — الصق فقرة أطول أو أرفق ملف PDF/صورة.');
    return { fullText: src, segments: segs };
  }
  const mediaParts: GeminiPart[] = params.files.map((f) => ({
    inline_data: { mime_type: f.mimeType, data: f.data }
  }));
  const prompt =
    'استخرج فهرس الدروس والفقرات الموجودة فعلياً في الملف المرفق بدقة حرفية (لا تخترع شيئاً من خارج الملف).\n' +
    'أعد JSON صالحاً فقط بهذا الشكل:\n' +
    '{"segments":[{"title":"عنوان الدرس أو الفقرة","kind":"lesson|paragraph|rule","pageHint":"ص 12","body":"النص المستخرج بدقة من هذه الفقرة"}]}\n' +
    'استخرج حتى 12 فقرة واضحة.';
  const res = await callGeminiSmart([{ text: prompt }, ...mediaParts], {
    isJson: true,
    maxTokens: 6144,
    temperature: 0.1,
    timeoutMs: 85000,
    onProgress: params.onProgress
  });
  const parsed = safeParseAIJson<{ segments?: Array<{ title?: string; kind?: string; pageHint?: string; body?: string }> }>(res.text);
  const rawSegs = Array.isArray(parsed?.segments) ? parsed.segments : [];
  const segments: ExtractedSegment[] = rawSegs
    .map((s, idx) => {
      const body = String(s.body || '').trim();
      const title = String(s.title || ('فقرة ' + (idx + 1))).trim();
      if (!title && !body) return null;
      const k = s.kind === 'lesson' || s.kind === 'rule' ? s.kind : 'paragraph';
      return {
        id: 'SEG_' + (idx + 1),
        title: title.slice(0, 64),
        kind: k,
        pageHint: s.pageHint ? String(s.pageHint).trim().slice(0, 20) : undefined,
        excerpt: body.replace(/\s+/g, ' ').slice(0, 110),
        body: body || title
      } as ExtractedSegment;
    })
    .filter((x): x is ExtractedSegment => x !== null);
  if (!segments.length) throw new Error('لم يُعثر على فقرات واضحة داخل المرفق — تأكد من وضوح الصورة أو ملف PDF.');
  const fullText = segments.map((s) => s.title + '\n' + s.body).join('\n\n');
  return { fullText, segments };
}

export async function generateScopedEduCardsWithAI(params: {
  title: string;
  subject: string;
  sourceText: string;
  files: UploadedFile[];
  format: CardFormat;
  slideCount: number;
  scope: CardScopeConfig;
  segments: ExtractedSegment[];
  onProgress?: (m: string) => void;
}): Promise<{ title: string; subject: string; slides: EduCardSlide[]; scopeSummary: string }> {
  const sliced = applyCardScopeSlice(params.sourceText, params.scope, params.segments);
  const scopeInstr =
    'قيد النطاق الصارم: ' + sliced.scopeSummary +
    (params.scope.strictScope ? ' — ممنوع تماماً إضافة معلومات من خارج النص/الملف المحدد.' : '') +
    (params.scope.vocalizeArabic ? ' — أضف التشكيل العربي الصحيح على الكلمات المهمة.' : '');
  const enrichedSource = scopeInstr + (sliced.effectiveText ? ('\n\nالمحتوى المحدد:\n' + sliced.effectiveText) : '');
  const out = await generateEduCardsWithAI({
    title: params.title || params.scope.lessonOrTopic || 'بطاقة تعليمية',
    subject: params.subject,
    sourceText: enrichedSource,
    files: params.scope.selectedSegmentIds.length ? [] : params.files,
    format: params.format,
    slideCount: params.slideCount,
    onProgress: params.onProgress
  });
  return { ...out, scopeSummary: sliced.scopeSummary };
}

export async function rewriteSingleCardWithAI(
  sl: EduCardSlide,
  mode: 'simplify' | 'vocalize' | 'deepen' | 'qa',
  onProgress?: (m: string) => void
): Promise<EduCardSlide> {
  const modePrompt =
    mode === 'simplify' ? 'بسّط الصياغة لتناسب طلاب المرحلة الابتدائية بجمل قصيرة جداً وواضحة.'
    : mode === 'vocalize' ? 'أضف التشكيل العربي الكامل والدقيق على العنوان والنقاط والخلاصة دون تغيير المعنى.'
    : mode === 'deepen' ? 'أضف مثالاً تطبيقياً قصيراً ومقنعاً لكل نقطة مع الحفاظ على الإيجاز.'
    : 'حوّل كل نقطة إلى سؤال قصير وإجابة نموذجية مباشرة (بصيغة سؤال وجواب).';
  const prompt =
    'أنت محرر بطاقات تعليمية عربية. نفّذ الطلب التالي على هذه الشريحة فقط:\n' + modePrompt +
    '\nالبيانات الحالية JSON:\n' + JSON.stringify({ badge: sl.badge, heading: sl.heading, subtitle: sl.subtitle, items: sl.items, takeaway: sl.takeaway }) +
    '\nأعد JSON صالحاً فقط بنفس البنية تماماً: {"badge":"","heading":"","subtitle":"","items":[{"title":"","text":""}],"takeaway":""}';
  const res = await callGeminiSmart([{ text: prompt }], {
    isJson: true,
    maxTokens: 2048,
    temperature: 0.2,
    timeoutMs: 55000,
    onProgress
  });
  const parsed = safeParseAIJson<Partial<EduCardSlide>>(res.text);
  if (!parsed || !parsed.heading) throw new Error('تعذّر تحسين البطاقة حالياً.');
  return {
    ...sl,
    badge: String(parsed.badge || sl.badge),
    heading: String(parsed.heading || sl.heading),
    subtitle: String(parsed.subtitle ?? sl.subtitle),
    items: Array.isArray(parsed.items) && parsed.items.length
      ? parsed.items.map((it) => ({ title: String(it.title || '').trim(), text: String(it.text || '').trim() })).filter((it) => it.title || it.text)
      : sl.items,
    takeaway: String(parsed.takeaway ?? sl.takeaway)
  };
}
