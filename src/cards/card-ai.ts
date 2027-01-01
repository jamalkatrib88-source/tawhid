import type { UploadedFile } from '../core/types';
import { normArAlnum } from '../core/architecture';
import { callGeminiSmart, generateImageWithGemini, safeParseAIJson, type GeminiPart } from '../ai/gemini-engine';
import { getCachedDocExtract, setCachedDocExtract } from '../ai/doc-cache';
import { CARD_AI_STYLES, CARD_HYBRID_SCENES, type CardFormat, type EduCardItem, type EduCardSlide } from './card-types';
import { applyCardScopeSlice, extractLocalSegmentsFromText, type CardScopeConfig, type ExtractedSegment } from './card-scope';

function normalizeArForSim(raw: string): string {
  return normArAlnum(raw);
}

function tokenSetForSim(raw: string): Set<string> {
  const stop = new Set(['في', 'من', 'على', 'الي', 'عن', 'هو', 'هي', 'ان', 'او', 'مع', 'هذا', 'هذه', 'التي', 'الذي', 'ما', 'لا', 'كل']);
  return new Set(
    normalizeArForSim(raw)
      .split(' ')
      .filter((w) => w.length >= 2 && !stop.has(w))
  );
}

function textOverlapRatio(a: string, b: string): number {
  const sa = tokenSetForSim(a);
  const sb = tokenSetForSim(b);
  if (!sa.size || !sb.size) return 0;
  let inter = 0;
  sa.forEach((w) => { if (sb.has(w)) inter++; });
  const minSz = Math.min(sa.size, sb.size);
  return minSz > 0 ? inter / minSz : 0;
}

function countWords(s: string): number {
  const clean = String(s || '').trim();
  return clean ? clean.split(/\s+/).length : 0;
}

function dedupeAndCleanSlide(slide: EduCardSlide): EduCardSlide {
  const kept: EduCardItem[] = [];
  const rawItems = Array.isArray(slide.items) ? slide.items : [];
  for (const it of rawItems) {
    const title = String(it.title || '').trim();
    const text = String(it.text || '').trim();
    if (!title && !text) continue;
    const combined = (title + ' ' + text).trim();
    const isDup = kept.some((prev) => {
      const prevBody = prev.text || prev.title;
      const curBody = text || title;
      if (prevBody && curBody && textOverlapRatio(prevBody, curBody) >= 0.65) return true;
      return textOverlapRatio((prev.title + ' ' + prev.text).trim(), combined) >= 0.72;
    });
    if (!isDup) {
      kept.push({ title, text, ...(it.tag ? { tag: it.tag } : {}) });
    }
  }

  let takeaway = String(slide.takeaway || '').trim();
  if (takeaway) {
    const leadRef = kept[0]?.text || kept[0]?.title || '';
    if (
      (leadRef && textOverlapRatio(takeaway, leadRef) >= 0.58) ||
      (slide.heading && textOverlapRatio(takeaway, slide.heading) >= 0.75)
    ) {
      takeaway = '';
    }
  }

  let subtitle = String(slide.subtitle || '').trim();
  if (subtitle && slide.heading && textOverlapRatio(subtitle, slide.heading) >= 0.8) {
    subtitle = '';
  }

  return {
    ...slide,
    subtitle,
    items: kept,
    takeaway
  };
}

function autoBalanceSlides(slides: EduCardSlide[], format: CardFormat, exactCount = 0): EduCardSlide[] {
  if (exactCount === 1) {
    // STRICT 1-CARD MODE: Merge everything cleanly onto 1 single rich card (up to 10 points, filling 100% of card space!)
    const first = slides[0];
    if (!first) return [];
    if (slides.length === 1) {
      return [{ ...first, items: (first.items || []).slice(0, 10) }];
    }
    const mergedItems: EduCardItem[] = [];
    slides.forEach((sl) => {
      (sl.items || []).forEach((it) => { if (mergedItems.length < 10) mergedItems.push(it); });
    });
    return [{
      ...first,
      items: mergedItems,
      takeaway: slides[slides.length - 1]?.takeaway || first.takeaway || ''
    }];
  }
  if (exactCount > 1 && slides.length === exactCount) {
    return slides.slice(0, exactCount);
  }
  if (format === 'quote' || format === 'compare') return slides.slice(0, 10);
  const maxItemsPerSlide = format === 'qa' ? 4 : 5;
  const maxWordsPerSlide = 95;
  const out: EduCardSlide[] = [];

  for (const sl of slides) {
    const items = sl.items || [];
    const totalWords = items.reduce((acc, it) => acc + countWords(it.title) + countWords(it.text), 0);
    if (items.length <= maxItemsPerSlide && totalWords <= maxWordsPerSlide) {
      out.push(sl);
      continue;
    }
    const chunks: EduCardItem[][] = [];
    let cur: EduCardItem[] = [];
    let curWords = 0;
    for (const it of items) {
      const iw = countWords(it.title) + countWords(it.text);
      if (cur.length > 0 && (cur.length >= maxItemsPerSlide || curWords + iw > maxWordsPerSlide)) {
        chunks.push(cur);
        cur = [];
        curWords = 0;
      }
      cur.push(it);
      curWords += iw;
    }
    if (cur.length) chunks.push(cur);

    chunks.forEach((chunk, ci) => {
      out.push({
        ...sl,
        heading: chunks.length > 1 && ci > 0 ? sl.heading + ' (' + (ci + 1) + '/' + chunks.length + ')' : sl.heading,
        subtitle: ci === 0 ? sl.subtitle : '',
        items: chunk,
        takeaway: ci === chunks.length - 1 ? sl.takeaway : ''
      });
    });
  }
  return out.slice(0, 10);
}

/**
 * Instant local smart parser (10ms, works 100% offline with zero API calls!)
 */
export function parseTextToEduSlides(raw: string, title: string, subject: string, format: CardFormat = 'summary', exactCount = 0): EduCardSlide[] {
  const base = parseTextToEduSlide(raw, title, subject);
  return autoBalanceSlides([base], format, exactCount);
}

export function parseTextToEduSlide(raw: string, title: string, subject: string): EduCardSlide {
  const lines = String(raw || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const items: Array<{ title: string; text: string }> = [];
  let explicitTakeaway = '';

  lines.forEach((ln) => {
    const cleaned = ln.replace(/^(\d+|[١٢٣٤٥٦٧٨٩٠]+|[\-\*•▪])\s*[\.\-\):،]?\s*/, '').trim();
    if (!cleaned) return;
    if (/^(الخلاصة|الزبدة|ملاحظة ختامية)\s*[:：—]/.test(cleaned)) {
      explicitTakeaway = cleaned.replace(/^(الخلاصة|الزبدة|ملاحظة ختامية)\s*[:：—]\s*/, '').trim();
      return;
    }
    const parts = cleaned.split(/[:：—]/);
    if (parts.length > 1 && parts[0].trim().length <= 48) {
      items.push({ title: parts[0].trim(), text: parts.slice(1).join(' — ').trim() });
    } else {
      const words = cleaned.split(/\s+/);
      if (words.length <= 7) items.push({ title: cleaned, text: '' });
      else items.push({ title: '', text: cleaned });
    }
  });

  if (!items.length) {
    items.push(
      { title: 'الفكرة الأولى', text: 'اكتب نص الدرس أو اضغط «توليد بالذكاء» لتنظيمه في بطاقات تعليمية احترافية.' },
      { title: 'التطبيق العملي', text: 'يمكنك النقر مباشرةً على أي نص فوق البطاقة لتعديله فوراً.' }
    );
  }

  return dedupeAndCleanSlide({
    badge: subject || 'ملخص تعليمي',
    heading: title || (items[0]?.title ? items[0].title.slice(0, 44) : 'ملخّص الدرس'),
    subtitle: '',
    items: items.slice(0, 12),
    takeaway: explicitTakeaway
  });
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
        [{
          text:
            'استخرج 100% من نص الصفحة/الملف المرفق بدقة حرفية تامة بالعربية الفصيحة دون إسقاط أي فقرة أو تفريع أو مخطط داخل إطار أو آية أو حديث أو مثال. ' +
            'رتّب الاستخراج بعناوين واضحة لكل فقرة أو مخطط.'
        }, ...mediaParts],
        { isJson: false, maxTokens: 6144, temperature: 0.1, timeoutMs: 75000, onProgress: params.onProgress }
      );
      if (ext.text && ext.text.length > 60) {
        extracted = ext.text.trim();
        await setCachedDocExtract(params.files, extracted, ext.model);
      }
    }
  }

  const fmtGuide: Record<string, string> = {
    summary: 'وزّع جميع أفكار وفقرات الدرس الفعلية في items (كل عنصر بعنوان دقيق title وشرح وافٍ وواضح text)، يمكنك وضع أهم كلمة بين *نجمتين*. لا تسقط أي فقرة من المصدر.',
    concept: 'استوعب كل ما ورد في المصدر حول المفهوم دون قالب جامد: ضع التعريف في العنصر الأول، ثم أضف كل ما ورد فعلياً في المصدر (الأقسام، المخططات، الأدلة، الشروط، الأمثلة) كعناصر مستقلة بعناوينها الحقيقية. ممنوع اختلاق «مثال واقعي» أو «فائدة أولى/ثانية» غير موجودة في النص، وممنوع تكرار التعريف.',
    compare: 'مقارنة دقيقة بين المفهومين الواردين في المصدر: املأ rightTitle وleftTitle، وضع نقاط المقارنة الفعلية بالتساوي في items دون حشو.',
    steps: 'خطوات أو أحداث متسلسلة من المصدر في items بترتيبها الصحيح (عنوان مختصر وشرح واضح لكل خطوة).',
    quote: 'بطاقة حكمة أو آية أو حديث: heading هو النص الدقيق المضبوط حرفياً، وsubtitle هو الفائدة أو الشرح المباشر من المصدر.',
    qa: 'بطاقة سؤال وجواب تغطي كامل نقاط الدرس: title هو السؤال الدقيق، وtext هو الإجابة النموذجية الكاملة من المصدر.',
    formula: 'بطاقة قانون ومثال: العنصر الأول في items هو القانون أو القاعدة الرئيسية، والبقية أمثلة وتطبيقات من المصدر.',
    story: 'بطاقة براعم مصوّرة للصغار: نقاط واضحة ومحبّبة ومشكّلة بالتشكيل العربي الصحيح تغطي فكرة الدرس كاملة.',
    mindmap: 'خريطة ذهنية متفرّعة من الفكرة المركزية في heading إلى فروع واضحة ومنظّمة في items (عنوان الفرع في title وتفصيله المختصر في text).',
    timeline: 'خط زمني متسلسل للأحداث أو المراحل الواردة في المصدر داخل items بترتيبها الصحيح (الزمن أو المرحلة في title والتفاصيل في text).',
    flowchart: 'مخطط انسيابي يوضح تسلسل الخطوات أو الشروط في items بترتيب منطقي واضح من المصدر.',
    tree: 'مخطط شجري هرمي يقسّم الموضوع الرئيسي في heading إلى أقسام وفروع دقيقة في items.',
    infographic: 'بطاقة إنفوغرافيك تعليمي مركّز يعرض أهم الحقائق والأقسام الفعلية من المصدر بوضوح وإيجاز.'
  };

  const isAutoCount = Number(params.slideCount) === 0;
  const requestedCount = isAutoCount ? 0 : Math.max(1, Math.min(8, Number(params.slideCount) || 1));
  const combinedSourceWords = countWords(extracted) + countWords(params.sourceText);
  const autoNeededSlides = isAutoCount
    ? (combinedSourceWords > 70 ? Math.min(6, Math.max(1, Math.ceil(combinedSourceWords / 85))) : 1)
    : requestedCount;

  const slideCountDirective = !isAutoCount
    ? (requestedCount === 1
      ? 'إلزام صارم 100%: أرجع بطاقة واحدة فقط (slides.length === 1 بالضبط!). لخّص كامل الدرس/الصورة بذكاء في هذه البطاقة الواحدة عبر 6 إلى 10 نقاط موجزة ومكتنزة تستغل كل ملليمتر في البطاقة بنظام الشبكة دون إسقاط أي محور رئيسي ودون ترك فراغ.'
      : 'إلزام صارم 100%: أرجع بالضبط ' + requestedCount + ' بطاقات متوازنة (slides.length === ' + requestedCount + ')، بحيث تكون كل بطاقة غنية ومتساوية في الكثافة (4 إلى 6 نقاط لكل بطاقة) وممنوع ترك بطاقة أخيرة شبه فارغة بنقطتين فقط!')
    : 'وزّع المحتوى بتوازن تام على ' + autoNeededSlides + ' بطاقات متساوية الكثافة (4 إلى 6 نقاط لكل بطاقة، وممنوع ترك بطاقة أخيرة هزيلة بنقطتين فقط).';

  const prompt =
    'أنت مصمم محتوى تعليمي خبير. التزم 100% بمحتوى المصدر المرفق بالعربية الفصيحة السليمة (صفر أخطاء إملائية، صفر حشو، صفر تكرار).\n' +
    'قواعد إلزامية صارمة:\n' +
    '1) التغطية الكاملة 100%: لا تقتطع فقرات أو مخططات أو تفريعات من الصفحة المرفقة؛ استوعب كل المعلومات المهمة في المصدر.\n' +
    '2) منع التكرار المطلق: يُمنع تماماً تكرار التعريف أو إعادة صياغة نفس الجملة في عنصر ثانٍ أو في حقل takeaway. إذا لم توجد خلاصة إضافية مختلفة في المصدر، اترك takeaway نصاً فارغاً "".\n' +
    '3) منع الحشو والاختلاق: لا تخترع عناوين مثل «المثال الواقعي» أو «الفائدة الأولى» إذا لم تكن موجودة في المصدر؛ استخدم العناوين الحقيقية من الدرس.\n' +
    '3ب) عناوين حقيقية ومميّزة: يُمنع منعاً باتاً استخدام عناوين عامة مكرّرة مثل «بطاقة تعليمية مركّزة»؛ ضع في heading عنوان الموضوع الحقيقي لكل بطاقة من صلب النص/الصورة (مثلاً: أمهات المؤمنين — خديجة وعائشة وحفصة).\n' +
    '4) توزيع الشرائح: ' + slideCountDirective + '\n' +
    '5) نمط العرض المختار (' + params.format + '): ' + (fmtGuide[params.format] || fmtGuide.summary) + '\n\n' +
    (params.title ? 'العنوان: ' + params.title + '\n' : '') +
    (params.subject ? 'المادة: ' + params.subject + '\n' : '') +
    (extracted ? 'نص المرفق الكامل:\n' + extracted.slice(0, 12000) + '\n' : '') +
    (params.sourceText ? 'نص الدرس:\n' + params.sourceText.slice(0, 8000) + '\n' : '') +
    '\nأرجع JSON صالحاً فقط بهذا الشكل:\n' +
    '{"title":"","subject":"","slides":[{"badge":"","heading":"","subtitle":"","rightTitle":"","leftTitle":"","items":[{"title":"","text":""}],"takeaway":""}]}';

  const res = await callGeminiSmart(
    [{ text: prompt }, ...(extracted ? [] : mediaParts)],
    { isJson: true, maxTokens: 6144, temperature: 0.25, timeoutMs: 75000, onProgress: params.onProgress }
  );

  const parsed = safeParseAIJson<{ title?: string; subject?: string; slides?: Partial<EduCardSlide>[] }>(res.text);
  const rawSlides = Array.isArray(parsed?.slides) ? parsed.slides : [];
  if (!rawSlides.length) {
    throw new Error('لم يُرجع الذكاء بطاقات صالحة — حاول مجدداً أو اكتب ملخصاً أوضح.');
  }

  const mappedSlides: EduCardSlide[] = rawSlides.slice(0, 10).map((s, idx) => dedupeAndCleanSlide({
    badge: String(s.badge || params.subject || 'بطاقة ' + (idx + 1)).trim(),
    heading: String(s.heading || params.title || 'درس تعليمي').trim(),
    subtitle: String(s.subtitle || '').trim(),
    rightTitle: String(s.rightTitle || '').trim() || undefined,
    leftTitle: String(s.leftTitle || '').trim() || undefined,
    items: Array.isArray(s.items)
      ? s.items.slice(0, 12).map((it) => ({
          title: String(it.title || '').trim(),
          text: String(it.text || '').trim()
        })).filter((it) => it.title || it.text)
      : [],
    takeaway: String(s.takeaway || '').trim()
  }));

  const slides = autoBalanceSlides(mappedSlides, params.format);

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
    '", clean wide 16:9 banner framing, harmonious bright inviting colors, STRICTLY ZERO humans, ZERO faces, ZERO women, ZERO living creatures, ZERO animals, ZERO statues or idols — purely Islamic geometric arabesque, serene architecture, open books, lanterns, and nature, ZERO text, ZERO letters, ZERO numbers, ZERO watermarks, ZERO logos, 8k masterwork';
  const out = await generateImageWithGemini(prompt, onProgress, '16:9');
  return { dataUrl: out.dataUrl, provider: out.provider };
}

export async function generateAiArtisticCardBackdrop(
  topic: string,
  styleId: string,
  ratio: string,
  onProgress?: (m: string) => void
): Promise<{ dataUrl: string; provider: string }> {
  const st = CARD_AI_STYLES.find((s) => s.id === styleId) || CARD_AI_STYLES[0];
  const arMap: Record<string, '1:1' | '3:4' | '4:3' | '9:16' | '16:9'> = {
    '1:1': '1:1', '4:5': '3:4', '3:4': '3:4', '9:16': '9:16', '4:3': '4:3', '16:9': '16:9'
  };
  const targetAr = arMap[ratio] || '3:4';
  const prompt =
    st.prompt +
    ', breathtaking full-bleed artistic educational poster background inspired by "' +
    String(topic || 'Islamic knowledge and wisdom').trim() +
    '", rich sculpted ornate border motifs concentrated softly along outer edges and corners, calm luminous open center area for crisp Arabic infographic typography, layered 3D ambient golden lighting, harmonious warm jewel-tone palette, STRICTLY ZERO humans, ZERO faces, ZERO women, ZERO living creatures, ZERO animals, ZERO statues, ZERO text, ZERO letters, ZERO numbers, ZERO watermarks, 8k fine-art masterwork';
  const out = await generateImageWithGemini(prompt, onProgress, targetAr);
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
    'استخرج فهرس الدروس والفقرات والمخططات الموجودة فعلياً في الملف المرفق بدقة حرفية (لا تخترع شيئاً من خارج الملف).\n' +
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
  sourceMode?: 'files_only' | 'text_only' | 'both';
  languageLevel?: 'auto' | 'L1' | 'L2' | 'L3';
  format: CardFormat;
  slideCount: number;
  scope: CardScopeConfig;
  segments: ExtractedSegment[];
  onProgress?: (m: string) => void;
}): Promise<{ title: string; subject: string; slides: EduCardSlide[]; scopeSummary: string }> {
  const effMode = params.sourceMode || 'both';
  const activeText = effMode === 'files_only' ? '' : String(params.sourceText || '').trim();
  const activeFiles = effMode === 'text_only' ? [] : (params.files || []);
  const sliced = applyCardScopeSlice(activeText, params.scope, params.segments);
  const lvGuide =
    params.languageLevel === 'L1' ? ' — لغة مبسّطة جداً تناسب البراعم (5–8 سنوات) مع تشكيل كامل بالحركات.'
    : params.languageLevel === 'L2' ? ' — لغة واضحة ومشوّقة تناسب الأشبال (9–11 سنة).'
    : params.languageLevel === 'L3' ? ' — صياغة عميقة ودقيقة بالأدلة والأمثلة تناسب الروّاد (12+ سنة).'
    : '';
  const scopeInstr =
    'قيد النطاق الصارم: ' + sliced.scopeSummary + lvGuide +
    (params.scope.strictScope ? ' — ممنوع تماماً إضافة معلومات من خارج النص/الملف المحدد.' : '') +
    (params.scope.vocalizeArabic ? ' — أضف التشكيل العربي الصحيح على الكلمات المهمة.' : '') +
    ' — التزم بالضوابط الشرعية ودقة لفظ الآيات ﴿ ﴾ والأحاديث « » دون أي تحريف أو اختلاق.';
  const enrichedSource = scopeInstr + (sliced.effectiveText ? ('\n\nالمحتوى المحدد:\n' + sliced.effectiveText) : '');
  const out = await generateEduCardsWithAI({
    title: params.title || params.scope.lessonOrTopic || 'بطاقة تعليمية',
    subject: params.subject,
    sourceText: enrichedSource,
    files: params.scope.selectedSegmentIds.length ? [] : activeFiles,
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
    mode === 'simplify' ? 'بسّط الصياغة لتناسب طلاب المرحلة الابتدائية بجمل قصيرة جداً وواضحة دون حذف الأفكار الأساسية.'
    : mode === 'vocalize' ? 'أضف التشكيل العربي الكامل والدقيق على العنوان والنقاط والخلاصة دون تغيير المعنى.'
    : mode === 'deepen' ? 'أضف مثالاً تطبيقياً قصيراً ومقنعاً لكل نقطة مع الحفاظ على الإيجاز ومنع التكرار.'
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
  return dedupeAndCleanSlide({
    ...sl,
    badge: String(parsed.badge || sl.badge),
    heading: String(parsed.heading || sl.heading),
    subtitle: String(parsed.subtitle ?? sl.subtitle),
    items: Array.isArray(parsed.items) && parsed.items.length
      ? parsed.items.map((it) => ({ title: String(it.title || '').trim(), text: String(it.text || '').trim() })).filter((it) => it.title || it.text)
      : sl.items,
    takeaway: String(parsed.takeaway ?? sl.takeaway)
  });
}

export interface CardSlideHealthReport {
  wordCount: number;
  itemCount: number;
  densityPct: number;
  crowded: boolean;
  hasBrokenStars: boolean;
  hasUnclosedBrackets: boolean;
  hasDuplicateItems: boolean;
  hasGibberish: boolean;
  tone: 'ok' | 'warn' | 'bad';
  summaryAr: string;
}

export function evaluateCardSlideHealth(slide: EduCardSlide): CardSlideHealthReport {
  const parts = [
    slide.badge || '',
    slide.heading || '',
    slide.subtitle || '',
    ...(slide.items || []).flatMap((it) => [it.title || '', it.text || '']),
    slide.takeaway || ''
  ];
  const combined = parts.join(' ');
  const wordCount = countWords(combined.replace(/\*/g, ''));
  const itemCount = (slide.items || []).length;
  const densityPct = Math.min(100, Math.round((wordCount / 72) * 100));
  const starCount = (combined.match(/\*/g) || []).length;
  const hasBrokenStars = starCount % 2 !== 0;
  const openP = (combined.match(/\(/g) || []).length;
  const closeP = (combined.match(/\)/g) || []).length;
  const openQ = (combined.match(/«/g) || []).length;
  const closeQ = (combined.match(/»/g) || []).length;
  const hasUnclosedBrackets = openP !== closeP || openQ !== closeQ;
  const hasGibberish = /[\uFFFD\x00-\x08\x0E-\x1F]/.test(combined);
  let hasDuplicateItems = false;
  const itemsArr = slide.items || [];
  for (let i = 0; i < itemsArr.length && !hasDuplicateItems; i++) {
    for (let j = i + 1; j < itemsArr.length; j++) {
      if (textOverlapRatio(itemsArr[i].title + ' ' + itemsArr[i].text, itemsArr[j].title + ' ' + itemsArr[j].text) >= 0.8) {
        hasDuplicateItems = true;
        break;
      }
    }
  }
  const crowded = wordCount > 115 || itemCount > 10;
  const sparse = wordCount < 28 && itemCount <= 2;

  const tone: 'ok' | 'warn' | 'bad' =
    hasGibberish ? 'bad' : (crowded || sparse || hasBrokenStars || hasUnclosedBrackets || hasDuplicateItems ? 'warn' : 'ok');

  const summaryAr =
    hasGibberish ? '⚠️ وُجدت محارف غير صالحة — راجع النص العربي.'
    : hasBrokenStars ? ('⚠️ علامة إبراز (*) غير مغلقة • كثافة ' + densityPct + '%')
    : hasUnclosedBrackets ? ('⚠️ قوس مفتوح غير مغلق ()/«» • كثافة ' + densityPct + '%')
    : hasDuplicateItems ? ('⚠️ توجد نقطتان متكررتان في الشريحة • كثافة ' + densityPct + '%')
    : crowded ? ('⚠️ البطاقة مزدحمة (كثافة ' + densityPct + '% • ' + wordCount + ' كلمة) — يُنصح بالتقسيم')
    : sparse ? ('💡 البطاقة شبه فارغة (كثافة ' + densityPct + '% • ' + itemCount + ' نقاط) — أضف تفاصيل أو ادمجها')
    : ('✅ توازن ومساحة مثالية • كثافة ' + densityPct + '% • ' + wordCount + ' كلمة');

  return { wordCount, itemCount, densityPct, crowded, hasBrokenStars, hasUnclosedBrackets, hasDuplicateItems, hasGibberish, tone, summaryAr };
}

export async function generateHybridEditorialScene(
  topic: string,
  sceneId: string,
  ratio: string,
  onProgress?: (m: string) => void
): Promise<{ dataUrl: string; provider: string; mood: 'dark' | 'light' }> {
  const sc = CARD_HYBRID_SCENES.find((s) => s.id === sceneId) || CARD_HYBRID_SCENES[0];
  const arMap: Record<string, '1:1' | '3:4' | '4:3' | '9:16' | '16:9'> = {
    '1:1': '1:1', '4:5': '3:4', '3:4': '3:4', '9:16': '9:16', '4:3': '4:3', '16:9': '16:9'
  };
  const targetAr = arMap[ratio] || '3:4';
  const prompt =
    sc.prompt +
    ', visually symbolizing the educational theme "' +
    String(topic || 'Islamic knowledge and Tawhid').trim() +
    '", STRICTLY ZERO humans, ZERO faces, ZERO women, ZERO living creatures, ZERO animals, ZERO statues or idols, ZERO text, ZERO letters, ZERO Arabic or English words, ZERO numbers, ZERO watermarks, 8k museum fine-art masterwork';
  const out = await generateImageWithGemini(prompt, onProgress, targetAr);
  return { dataUrl: out.dataUrl, provider: out.provider, mood: sc.mood };
}
