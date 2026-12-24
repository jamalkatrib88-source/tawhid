import { callGeminiSmart } from './gemini-engine';

export interface GroundedSourceLink {
  title: string;
  uri: string;
}

export interface WebResearchResult {
  query: string;
  model: string;
  answerMarkdown: string;
  sources: GroundedSourceLink[];
  hasVerifiedSources: boolean;
  timestampIso: string;
}

export async function runGroundedWebResearch(
  query: string,
  onProgress?: (m: string) => void
): Promise<WebResearchResult> {
  const cleanQ = String(query || '').trim();
  if (!cleanQ) throw new Error('اكتب موضوع البحث أو السؤال أولاً.');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('البحث في الإنترنت يتطلب اتصالاً نشطاً — يمكنك البحث في بياناتك المحلية أو استخدام البطاقات دون إنترنت.');
  }

  onProgress?.('🌐 جارٍ البحث الحي عبر Google Search وتوثيق المصادر...');
  const prompt =
    'أنت باحث أكاديمي وتربوي موثوق. ابحث عبر الإنترنت وأجب بالعربية الفصيحة الواضحة على السؤال التالي:\n' +
    '«' + cleanQ + '»\n\n' +
    'التزم بالهيكل التالي بدقة:\n' +
    '1. الخلاصة المباشرة (سطران واضحان).\n' +
    '2. الحقائق الموثّقة (3 إلى 5 نقاط مركّزة من المصادر الحية).\n' +
    '3. التمييز بين المعلومة الموثّقة وأي تقدير أو رأي.\n' +
    'لا تخترع مصادر أو روابط غير موجودة.';

  const out = await callGeminiSmart([{ text: prompt }], {
    isJson: false,
    useGoogleSearch: true,
    maxTokens: 2048,
    temperature: 0.2,
    timeoutMs: 45000,
    onProgress
  });

  const sources = Array.isArray(out.groundingSources) ? out.groundingSources : [];
  return {
    query: cleanQ,
    model: out.model,
    answerMarkdown: out.text.trim(),
    sources,
    hasVerifiedSources: sources.length > 0,
    timestampIso: new Date().toISOString()
  };
}
