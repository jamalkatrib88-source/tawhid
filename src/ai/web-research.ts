import { callGeminiSmart, type GroundingSourceLink } from './gemini-engine';

export interface GroundedResearchResult {
  query: string;
  summary: string;
  sources: GroundingSourceLink[];
  model: string;
  verifiedByLiveSearch: boolean;
}

/**
 * Opt-In Live Internet Intelligence (Pillar 3):
 * Uses Gemini Google Search Grounding when online, extracts verifiable source URLs,
 * and gracefully reports offline/unavailable state without breaking core app workflows.
 */
export async function runGroundedWebResearch(
  rawQuery: string,
  onProgress?: (m: string) => void
): Promise<GroundedResearchResult> {
  const query = String(rawQuery || '').trim();
  if (!query) throw new Error('أدخل سؤالاً أو موضوعاً للبحث الموثّق أولاً.');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('أنت في الوضع المحلي (أوفلاين) — البحث الموثّق عبر الإنترنت يتطلب اتصالاً؛ يمكنك البحث محلياً في اختباراتك وطلابك عبر Ctrl+K.');
  }

  const prompt =
    'أجب بدقة واختصار منظم بالعربية الفصيحة عن الاستفسار التالي مع الاعتماد على نتائج البحث الحية، ' +
    'وميّز بوضوح بين الحقائق الموثّقة وأي تقدير أو استنتاج، في 4 إلى 6 نقاط واضحة:\n\n' +
    query;

  const res = await callGeminiSmart([{ text: prompt }], {
    isJson: false,
    useGoogleSearch: true,
    maxTokens: 2048,
    temperature: 0.2,
    timeoutMs: 45000,
    onProgress
  });

  const sources = Array.isArray(res.groundingSources) ? res.groundingSources : [];
  return {
    query,
    summary: res.text.trim(),
    sources,
    model: res.model,
    verifiedByLiveSearch: sources.length > 0
  };
}
