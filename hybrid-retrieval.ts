import { appState, esc } from '../core/state';
import { idbGet, idbPut } from '../core/idb';
import { fetchTimeout } from '../core/cloud-adapter';
import { recordAppError } from '../core/error-log';
import { runGroundedWebResearch } from '../ai/web-research';
import type { EduCardDeck } from '../cards/card-types';
import {
  expandArabicQuery,
  normalizeArabicStrict,
  passesStrictArabicGate,
  reconstructOpenAlexAbstract,
  tokenizeArabicForRetrieval,
  verifyArabicDocument,
  type ArabicVerificationResult,
  type ArabicVerificationStatus
} from './arabic-nlp';

// ==================== PROVENANCE & SEPARATED 6-DIMENSION RECORD MODEL ====================
export type ResearchProviderId = 'openalex' | 'crossref' | 'gemini_grounding';

export interface ProvenanceLink {
  provider: ResearchProviderId;
  sourceId: string;
  sourceUrl: string;
  retrievedAtIso: string;
}

export interface MetadataConflict {
  field: 'title' | 'year' | 'publisher' | 'authors';
  values: Array<{ provider: ResearchProviderId; value: string }>;
}

export interface VerifiedResearchRecord {
  id: string;
  doi?: string;
  originalTitle: string;
  normalizedTitle: string;
  editionMarker?: string;
  authors: string[];
  year?: number;
  publisher?: string;
  abstractText: string;
  documentUrl?: string;
  sourceUrl: string;
  sourceId: string;
  primaryProvider: ResearchProviderId;
  retrievedAtIso: string;
  provenanceLinks: ProvenanceLink[];
  metadataConflicts: MetadataConflict[];

  // 6 STRICTLY SEPARATED DIMENSIONS (never collapsed into one misleading score!)
  relevance: {
    bm25Score: number;
    semanticScore: number;
    hybridScore: number;
    matchedTerms: string[];
    explanation: string;
  };
  arabicAuthenticity: ArabicVerificationResult;
  academicQuality: {
    level: 'high' | 'moderate' | 'unverified';
    citedByCount?: number;
    hasDoi: boolean;
    publicationType: string;
    evidenceNote: string;
  };
  bibliographicVerification: 'cross_provider_verified' | 'single_provider_structured' | 'web_grounded_only';
  fullTextAvailability: 'open_pdf' | 'html_page' | 'metadata_only';
  downloadPermission: 'open_access' | 'publisher_site' | 'unknown';

  // Real citation pointers (OpenAlex IDs / cited_by API URL — never invented!)
  openAlexId?: string;
  referencedWorkIds?: string[];
  citedByApiUrl?: string;
}

export interface SearchBudget {
  maxProviders: number;
  queriesPerProvider: number;
  pagesPerQuery: number;
  perPage: number;
  maxConcurrent: number;
  providerTimeoutMs: number;
  totalDurationMs: number;
  maxCollectedRecords: number;
  strictArabicOnly: boolean;
  allowArabicTranslations: boolean;
  includeGeminiGrounding: boolean;
}

export interface ProviderConnectivityStatus {
  id: ResearchProviderId;
  name: string;
  integrationMethod: string;
  paginationSupported: boolean;
  authRequirement: string;
  accessNotes: string;
  realRequestExecuted: boolean;
  realResponseReceived: boolean;
  lastTestedIso: string;
  status: 'untested' | 'operational' | 'degraded' | 'offline' | 'auth_required';
  lastError?: string;
}

export interface ResearchSessionState {
  query: string;
  strictArabicOnly: boolean;
  startedAtIso: string;
  updatedAtIso: string;
  completedPages: number;
  paused: boolean;
  cancelled: boolean;
  records: VerifiedResearchRecord[];
  excludedCount: number;
  duplicateMergedCount: number;
  providerStatuses: ProviderConnectivityStatus[];
  durationMs: number;
}

export interface LocalHybridHit {
  id: string;
  kind: 'student' | 'exam' | 'question' | 'roster' | 'card' | 'command';
  title: string;
  subtitle: string;
  highlightedHtml: string;
  badgeText: string;
  badgeTone: 'b-ok' | 'b-primary' | 'b-accent' | 'b-warn';
  sourceOrigin: 'local_stored';
  score: number;
  payloadId: string;
}

const RESEARCH_CHECKPOINT_KEY = 'research_session_checkpoint_v1';
const SEARCH_HISTORY_LS_KEY = 'tawhid_search_history_v1';
const EDITION_RE = /(?:الطبعة|الطبعه|ط\s*\d+|edition|ed\.|مزيدة|منقحة|المعدلة|الثانية|الثالثة|الرابعة|الخامسة)\s*[\d\u0660-\u0669]*/i;

const providerRegistry: Record<ResearchProviderId, ProviderConnectivityStatus> = {
  openalex: {
    id: 'openalex',
    name: 'OpenAlex Academic Graph API',
    integrationMethod: 'REST JSON API (https://api.openalex.org/works)',
    paginationSupported: true,
    authRequirement: 'لا يتطلب مفتاحاً مدفوعاً (مجاني مفتوح)',
    accessNotes: 'يوفّر الملخصات، DOI، عدد الاستشهادات، المراجع، وروابط PDF المفتوحة',
    realRequestExecuted: false,
    realResponseReceived: false,
    lastTestedIso: 'لم يُختبر بعد',
    status: 'untested'
  },
  crossref: {
    id: 'crossref',
    name: 'Crossref Bibliographic API',
    integrationMethod: 'REST JSON API (https://api.crossref.org/works)',
    paginationSupported: true,
    authRequirement: 'لا يتطلب مفتاحاً مدفوعاً (مجاني مفتوح)',
    accessNotes: 'موثّق بيبليوغرافي للناشرين وDOI وتدقيق تضارب البيانات',
    realRequestExecuted: false,
    realResponseReceived: false,
    lastTestedIso: 'لم يُختبر بعد',
    status: 'untested'
  },
  gemini_grounding: {
    id: 'gemini_grounding',
    name: 'Gemini Google Search Grounding',
    integrationMethod: 'Gemini API tools:[{google_search:{}}] عبر مفتاحك',
    paginationSupported: false,
    authRequirement: 'مفتاح Google Gemini API الخاص بالمستخدم',
    accessNotes: 'يجلب روابط ويب عربية حية وموثّقة من Google Search',
    realRequestExecuted: false,
    realResponseReceived: false,
    lastTestedIso: 'لم يُختبر بعد',
    status: 'untested'
  }
};

export function getProviderConnectivityRegistry(): ProviderConnectivityStatus[] {
  return [
    { ...providerRegistry.openalex },
    { ...providerRegistry.crossref },
    { ...providerRegistry.gemini_grounding }
  ];
}

export function defaultSearchBudget(strictArabicOnly = true): SearchBudget {
  return {
    maxProviders: 3,
    queriesPerProvider: 2,
    pagesPerQuery: 2,
    perPage: 15,
    maxConcurrent: 2,
    providerTimeoutMs: 14000,
    totalDurationMs: 32000,
    maxCollectedRecords: 45,
    strictArabicOnly,
    allowArabicTranslations: true,
    includeGeminiGrounding: true
  };
}

// ==================== BM25 + CHARACTER-TRIGRAM CONCEPTUAL SIMILARITY ====================
function buildTrigrams(normText: string): Set<string> {
  const s = normText.replace(/\s+/g, ' ').trim();
  const out = new Set<string>();
  if (s.length < 3) {
    if (s) out.add(s);
    return out;
  }
  for (let i = 0; i <= s.length - 3; i++) {
    out.add(s.slice(i, i + 3));
  }
  return out;
}

export function computeTrigramCosine(normA: string, normB: string): number {
  const a = buildTrigrams(normA);
  const b = buildTrigrams(normB);
  if (!a.size || !b.size) return 0;
  let overlap = 0;
  a.forEach((g) => { if (b.has(g)) overlap++; });
  return overlap / Math.sqrt(a.size * b.size);
}

export function computeBm25Score(
  queryTokens: string[],
  expandedTokens: string[],
  docTokens: string[],
  avgDocLen: number,
  docFreqMap: Map<string, number>,
  totalDocs: number
): { bm25: number; matched: string[] } {
  if (!queryTokens.length || !docTokens.length) return { bm25: 0, matched: [] };
  const k1 = 1.5;
  const b = 0.75;
  const dl = docTokens.length;
  const tf = new Map<string, number>();
  docTokens.forEach((t) => tf.set(t, (tf.get(t) || 0) + 1));

  let score = 0;
  const matched: string[] = [];

  const scoreTerm = (tok: string, weight: number) => {
    const f = tf.get(tok) || 0;
    if (!f) return;
    const df = docFreqMap.get(tok) || 1;
    const idf = Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5));
    const num = f * (k1 + 1);
    const den = f + k1 * (1 - b + b * (dl / Math.max(1, avgDocLen)));
    score += weight * idf * (num / den);
    if (!matched.includes(tok)) matched.push(tok);
  };

  queryTokens.forEach((t) => scoreTerm(t, 1.0));
  expandedTokens.forEach((t) => {
    if (!queryTokens.includes(t)) scoreTerm(t, 0.45);
  });

  return { bm25: Number(score.toFixed(3)), matched };
}

export function highlightArabicMatch(originalText: string, rawQuery: string): string {
  const safe = esc(originalText || '');
  const normQ = normalizeArabicStrict(rawQuery);
  if (!normQ || normQ.length < 2) return safe;
  const qWords = normQ.split(' ').filter((w) => w.length >= 2);
  if (!qWords.length) return safe;

  return safe
    .split(/(\s+)/)
    .map((part) => {
      if (!part.trim()) return part;
      const np = normalizeArabicStrict(part);
      const hit = qWords.some((qw) => np.includes(qw) || qw.includes(np));
      return hit ? '<mark class="sr-mark">' + part + '</mark>' : part;
    })
    .join('');
}

// ==================== SEARCH HISTORY (LOCAL PERSISTENCE) ====================
export function getLocalSearchHistory(): string[] {
  try {
    const arr = JSON.parse(localStorage.getItem(SEARCH_HISTORY_LS_KEY) || '[]');
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string').slice(0, 10) : [];
  } catch (_) {
    return [];
  }
}

export function pushLocalSearchHistory(q: string): void {
  const clean = String(q || '').trim();
  if (clean.length < 2) return;
  try {
    const cur = getLocalSearchHistory().filter((x) => x !== clean);
    cur.unshift(clean);
    localStorage.setItem(SEARCH_HISTORY_LS_KEY, JSON.stringify(cur.slice(0, 10)));
  } catch (_) {}
}

// ==================== HYBRID LOCAL SEARCH ACROSS ALL TAWHID OS DATA ====================
export async function searchPersonalTawhidLocal(rawQuery: string): Promise<LocalHybridHit[]> {
  const exp = expandArabicQuery(rawQuery);
  if (!exp.normalized) return [];

  interface DocItem {
    hit: Omit<LocalHybridHit, 'score' | 'highlightedHtml'>;
    rawSearchText: string;
    tokens: string[];
    normText: string;
  }

  const docs: DocItem[] = [];

  // 1. Deduplicated Students (avoid flooding search with 6 rows of the same student!)
  const studentMap = new Map<string, { name: string; count: number; avg: number; sum: number }>();
  (appState.results || []).forEach((r) => {
    const nKey = normalizeArabicStrict(r.studentName);
    if (!nKey) return;
    const prev = studentMap.get(nKey);
    const pct = Number(r.percentage) || 0;
    if (!prev) studentMap.set(nKey, { name: r.studentName, count: 1, avg: pct, sum: pct });
    else {
      prev.count++;
      prev.sum += pct;
      prev.avg = Math.round(prev.sum / prev.count);
    }
  });
  studentMap.forEach((st, key) => {
    const rawTxt = st.name + ' طالب درجات نتائج';
    docs.push({
      hit: {
        id: 'stu_' + key,
        kind: 'student',
        title: st.name,
        subtitle: st.count + ' اختبار مسجّل • المتوسط ' + st.avg + '%',
        badgeText: st.avg + '%',
        badgeTone: st.avg >= 85 ? 'b-ok' : 'b-primary',
        sourceOrigin: 'local_stored',
        payloadId: st.name
      },
      rawSearchText: rawTxt,
      normText: normalizeArabicStrict(rawTxt),
      tokens: tokenizeArabicForRetrieval(rawTxt)
    });
  });

  // 2. Exams
  (appState.exams || []).forEach((ex) => {
    const rawTxt = [ex.title, ex.subject, ex.grade, ex.examId].filter(Boolean).join(' ');
    docs.push({
      hit: {
        id: 'ex_' + ex.examId,
        kind: 'exam',
        title: ex.title,
        subtitle: (ex.subject || 'اختبار') + (ex.grade ? ' • ' + ex.grade : ''),
        badgeText: 'اختبار',
        badgeTone: 'b-primary',
        sourceOrigin: 'local_stored',
        payloadId: ex.examId
      },
      rawSearchText: rawTxt,
      normText: normalizeArabicStrict(rawTxt),
      tokens: tokenizeArabicForRetrieval(rawTxt)
    });
  });

  // 3. Question Bank
  (appState.qBank || []).slice(0, 200).forEach((q, idx) => {
    const rawTxt = [q.text, q.subject, q.unit, q.explanation].filter(Boolean).join(' ');
    docs.push({
      hit: {
        id: 'qb_' + (q.id || idx),
        kind: 'question',
        title: q.text.slice(0, 74) + (q.text.length > 74 ? '…' : ''),
        subtitle: 'بنك الأسئلة' + (q.subject ? ' • ' + q.subject : ''),
        badgeText: 'سؤال',
        badgeTone: 'b-accent',
        sourceOrigin: 'local_stored',
        payloadId: q.id || String(idx)
      },
      rawSearchText: rawTxt,
      normText: normalizeArabicStrict(rawTxt),
      tokens: tokenizeArabicForRetrieval(rawTxt)
    });
  });

  // 4. Card Studio Gallery (IndexedDB)
  try {
    const gRec = await idbGet<{ key: string; list?: EduCardDeck[] }>('kv', 'edu_card_gallery_v1');
    const cards = Array.isArray(gRec?.list) ? gRec.list : [];
    cards.forEach((dk) => {
      const rawTxt = [dk.title, dk.subject, dk.slides?.[0]?.heading].filter(Boolean).join(' ');
      docs.push({
        hit: {
          id: 'cd_' + dk.id,
          kind: 'card',
          title: dk.slides?.[0]?.heading || dk.title,
          subtitle: 'بطاقة تعليمية • ' + (dk.subject || '') + ' (' + dk.slides.length + ' شريحة)',
          badgeText: 'بطاقة',
          badgeTone: 'b-accent',
          sourceOrigin: 'local_stored',
          payloadId: dk.id
        },
        rawSearchText: rawTxt,
        normText: normalizeArabicStrict(rawTxt),
        tokens: tokenizeArabicForRetrieval(rawTxt)
      });
    });
  } catch (_) {}

  if (!docs.length) return [];

  const avgLen = docs.reduce((s, d) => s + d.tokens.length, 0) / docs.length;
  const df = new Map<string, number>();
  docs.forEach((d) => {
    new Set(d.tokens).forEach((t) => df.set(t, (df.get(t) || 0) + 1));
  });
  const expToks = exp.expandedTerms.flatMap((t) => tokenizeArabicForRetrieval(t));

  const ranked: LocalHybridHit[] = [];
  docs.forEach((d) => {
    const exactSub = d.normText.includes(exp.normalized) ? 2.4 : 0;
    const { bm25 } = computeBm25Score(exp.coreTokens, expToks, d.tokens, avgLen, df, docs.length);
    const tri = computeTrigramCosine(exp.normalized, d.normText);
    const total = exactSub + bm25 + tri * 1.4;
    if (total >= 0.45) {
      ranked.push({
        ...d.hit,
        highlightedHtml: highlightArabicMatch(d.hit.title, rawQuery),
        score: Number(total.toFixed(3))
      });
    }
  });

  ranked.sort((a, b) => b.score - a.score);
  return ranked.slice(0, 18);
}

// ==================== CONSERVATIVE EDITION-PRESERVING DEDUPLICATION ====================
function extractEditionMarker(title: string): string | undefined {
  const m = String(title || '').match(EDITION_RE);
  return m ? normalizeArabicStrict(m[0]) : undefined;
}

export function deduplicateResearchRecords(records: VerifiedResearchRecord[]): {
  unique: VerifiedResearchRecord[];
  mergedCount: number;
} {
  const out: VerifiedResearchRecord[] = [];
  let mergedCount = 0;

  for (const rec of records) {
    const recEd = rec.editionMarker || extractEditionMarker(rec.originalTitle);
    const isTrans = rec.arabicAuthenticity.status === 'arabic_translation';

    const matchIdx = out.findIndex((existing) => {
      // NEVER merge distinct editions or a translation with an original!
      const exEd = existing.editionMarker || extractEditionMarker(existing.originalTitle);
      const exTrans = existing.arabicAuthenticity.status === 'arabic_translation';
      if (recEd && exEd && recEd !== exEd) return false;
      if (isTrans !== exTrans) return false;

      // Exact DOI match (strongest signal)
      if (rec.doi && existing.doi && rec.doi.toLowerCase() === existing.doi.toLowerCase()) {
        return true;
      }

      // Conservative title + year match (preserve different years if editions might differ)
      const sim = computeTrigramCosine(existing.normalizedTitle, rec.normalizedTitle);
      const sameTitle = existing.normalizedTitle === rec.normalizedTitle || sim >= 0.90;
      if (!sameTitle) return false;
      if (existing.year && rec.year && existing.year !== rec.year) return false;
      return true;
    });

    if (matchIdx < 0) {
      out.push({ ...rec, editionMarker: recEd });
    } else {
      mergedCount++;
      const target = out[matchIdx];

      // Consolidate all source URLs
      rec.provenanceLinks.forEach((lnk) => {
        if (!target.provenanceLinks.some((x) => x.sourceUrl === lnk.sourceUrl)) {
          target.provenanceLinks.push(lnk);
        }
      });

      // Preserve competing metadata discrepancies explicitly instead of silently overwriting!
      const checkConflict = (field: MetadataConflict['field'], v1: string, v2: string) => {
        if (v1 && v2 && normalizeArabicStrict(v1) !== normalizeArabicStrict(v2)) {
          const existingC = target.metadataConflicts.find((c) => c.field === field);
          if (!existingC) {
            target.metadataConflicts.push({
              field,
              values: [
                { provider: target.primaryProvider, value: v1 },
                { provider: rec.primaryProvider, value: v2 }
              ]
            });
          } else if (!existingC.values.some((x) => x.value === v2)) {
            existingC.values.push({ provider: rec.primaryProvider, value: v2 });
          }
        }
      };

      checkConflict('publisher', target.publisher || '', rec.publisher || '');
      checkConflict('title', target.originalTitle, rec.originalTitle);
      if (target.primaryProvider !== rec.primaryProvider) {
        target.bibliographicVerification = 'cross_provider_verified';
      }
      if (!target.documentUrl && rec.documentUrl) {
        target.documentUrl = rec.documentUrl;
        target.fullTextAvailability = rec.fullTextAvailability;
        target.downloadPermission = rec.downloadPermission;
      }
      if (rec.abstractText.length > target.abstractText.length) {
        target.abstractText = rec.abstractText;
        target.arabicAuthenticity = verifyArabicDocument({
          title: target.originalTitle,
          abstractText: target.abstractText,
          declaredLanguage: 'ar'
        });
      }
    }
  }

  return { unique: out, mergedCount };
}

// ==================== REAL MULTI-PROVIDER FETCHERS (OPENALEX + CROSSREF + GEMINI) ====================
async function fetchOpenAlexPage(
  query: string,
  page: number,
  perPage: number,
  strictArabic: boolean,
  timeoutMs: number
): Promise<VerifiedResearchRecord[]> {
  providerRegistry.openalex.realRequestExecuted = true;
  providerRegistry.openalex.lastTestedIso = new Date().toISOString();

  const filterParam = strictArabic ? '&filter=language:ar' : '';
  const url =
    'https://api.openalex.org/works?search=' +
    encodeURIComponent(query) +
    filterParam +
    '&per-page=' + perPage +
    '&page=' + page +
    '&select=id,doi,display_name,publication_year,language,cited_by_count,type,open_access,primary_location,authorships,abstract_inverted_index,referenced_works,cited_by_api_url';

  try {
    const res = await fetchTimeout(url, { method: 'GET' }, timeoutMs);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = (await res.json()) as {
      results?: Array<{
        id?: string;
        doi?: string;
        display_name?: string;
        publication_year?: number;
        language?: string;
        cited_by_count?: number;
        type?: string;
        open_access?: { is_oa?: boolean; oa_url?: string };
        primary_location?: { landing_page_url?: string; pdf_url?: string; source?: { display_name?: string } };
        authorships?: Array<{ author?: { display_name?: string } }>;
        abstract_inverted_index?: Record<string, number[]>;
        referenced_works?: string[];
        cited_by_api_url?: string;
      }>;
    };
    providerRegistry.openalex.realResponseReceived = true;
    providerRegistry.openalex.status = 'operational';
    providerRegistry.openalex.lastError = undefined;

    const now = new Date().toISOString();
    return (data.results || []).map((w) => {
      const title = String(w.display_name || '').trim();
      const abs = reconstructOpenAlexAbstract(w.abstract_inverted_index);
      const arCheck = verifyArabicDocument({
        title,
        abstractText: abs,
        declaredLanguage: w.language || ''
      });
      const pdfUrl = w.primary_location?.pdf_url || w.open_access?.oa_url || '';
      const landing = w.primary_location?.landing_page_url || w.doi || w.id || '';
      const doiClean = w.doi ? String(w.doi).replace(/^https?:\/\/doi\.org\//i, '') : undefined;
      const cited = typeof w.cited_by_count === 'number' ? w.cited_by_count : undefined;
      const venue = w.primary_location?.source?.display_name || undefined;

      return {
        id: 'oa_' + String(w.id || Math.random()).replace(/[^a-zA-Z0-9]/g, '').slice(-14),
        doi: doiClean,
        originalTitle: title || 'بدون عنوان',
        normalizedTitle: normalizeArabicStrict(title),
        editionMarker: extractEditionMarker(title),
        authors: (w.authorships || []).map((a) => String(a.author?.display_name || '').trim()).filter(Boolean).slice(0, 6),
        year: typeof w.publication_year === 'number' ? w.publication_year : undefined,
        publisher: venue,
        abstractText: abs,
        documentUrl: pdfUrl || landing || undefined,
        sourceUrl: String(w.id || landing),
        sourceId: String(w.id || ''),
        primaryProvider: 'openalex',
        retrievedAtIso: now,
        provenanceLinks: [{ provider: 'openalex', sourceId: String(w.id || ''), sourceUrl: String(w.id || landing), retrievedAtIso: now }],
        metadataConflicts: [],
        relevance: { bm25Score: 0, semanticScore: 0, hybridScore: 0, matchedTerms: [], explanation: '' },
        arabicAuthenticity: arCheck,
        academicQuality: {
          level: (cited && cited >= 5) || Boolean(doiClean && venue) ? 'high' : (doiClean || venue ? 'moderate' : 'unverified'),
          citedByCount: cited,
          hasDoi: Boolean(doiClean),
          publicationType: String(w.type || 'academic-work'),
          evidenceNote: (venue ? 'جهة النشر: ' + venue : 'جهة نشر غير مصرح بها') + (typeof cited === 'number' ? ' • استشهادات: ' + cited : '')
        },
        bibliographicVerification: 'single_provider_structured',
        fullTextAvailability: pdfUrl ? 'open_pdf' : (landing ? 'html_page' : 'metadata_only'),
        downloadPermission: w.open_access?.is_oa ? 'open_access' : (landing ? 'publisher_site' : 'unknown'),
        openAlexId: w.id,
        referencedWorkIds: Array.isArray(w.referenced_works) ? w.referenced_works.slice(0, 12) : [],
        citedByApiUrl: w.cited_by_api_url
      };
    });
  } catch (err) {
    providerRegistry.openalex.status = navigator.onLine === false ? 'offline' : 'degraded';
    providerRegistry.openalex.lastError = (err as Error).message;
    recordAppError('search.openalex', err);
    return [];
  }
}

async function fetchCrossrefPage(
  query: string,
  page: number,
  perPage: number,
  timeoutMs: number
): Promise<VerifiedResearchRecord[]> {
  providerRegistry.crossref.realRequestExecuted = true;
  providerRegistry.crossref.lastTestedIso = new Date().toISOString();

  const offset = (page - 1) * perPage;
  const url =
    'https://api.crossref.org/works?query=' +
    encodeURIComponent(query) +
    '&rows=' + perPage +
    '&offset=' + offset;

  try {
    const res = await fetchTimeout(url, { method: 'GET' }, timeoutMs);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = (await res.json()) as {
      message?: {
        items?: Array<{
          DOI?: string;
          URL?: string;
          title?: string[];
          abstract?: string;
          publisher?: string;
          type?: string;
          language?: string;
          'is-referenced-by-count'?: number;
          author?: Array<{ given?: string; family?: string }>;
          issued?: { 'date-parts'?: number[][] };
        }>;
      };
    };
    providerRegistry.crossref.realResponseReceived = true;
    providerRegistry.crossref.status = 'operational';
    providerRegistry.crossref.lastError = undefined;

    const now = new Date().toISOString();
    return (data.message?.items || []).map((it) => {
      const title = String(it.title?.[0] || '').trim();
      const absClean = String(it.abstract || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const arCheck = verifyArabicDocument({
        title,
        abstractText: absClean,
        declaredLanguage: it.language || ''
      });
      const yr = it.issued?.['date-parts']?.[0]?.[0];
      const cited = typeof it['is-referenced-by-count'] === 'number' ? it['is-referenced-by-count'] : undefined;
      const doi = it.DOI ? String(it.DOI).trim() : undefined;
      const srcUrl = it.URL || (doi ? 'https://doi.org/' + doi : '');

      return {
        id: 'cr_' + String(doi || Math.random()).replace(/[^a-zA-Z0-9]/g, '').slice(-14),
        doi,
        originalTitle: title || 'بدون عنوان',
        normalizedTitle: normalizeArabicStrict(title),
        editionMarker: extractEditionMarker(title),
        authors: (it.author || []).map((a) => [a.given, a.family].filter(Boolean).join(' ').trim()).filter(Boolean).slice(0, 6),
        year: typeof yr === 'number' ? yr : undefined,
        publisher: it.publisher || undefined,
        abstractText: absClean,
        documentUrl: srcUrl || undefined,
        sourceUrl: srcUrl,
        sourceId: doi || srcUrl,
        primaryProvider: 'crossref',
        retrievedAtIso: now,
        provenanceLinks: [{ provider: 'crossref', sourceId: doi || srcUrl, sourceUrl: srcUrl, retrievedAtIso: now }],
        metadataConflicts: [],
        relevance: { bm25Score: 0, semanticScore: 0, hybridScore: 0, matchedTerms: [], explanation: '' },
        arabicAuthenticity: arCheck,
        academicQuality: {
          level: (cited && cited >= 5) || Boolean(doi && it.publisher) ? 'high' : (doi ? 'moderate' : 'unverified'),
          citedByCount: cited,
          hasDoi: Boolean(doi),
          publicationType: String(it.type || 'journal-article'),
          evidenceNote: (it.publisher ? 'الناشر: ' + it.publisher : 'ناشر غير محدد') + (typeof cited === 'number' ? ' • استشهادات: ' + cited : '')
        },
        bibliographicVerification: 'single_provider_structured',
        fullTextAvailability: srcUrl ? 'html_page' : 'metadata_only',
        downloadPermission: srcUrl ? 'publisher_site' : 'unknown'
      };
    });
  } catch (err) {
    providerRegistry.crossref.status = navigator.onLine === false ? 'offline' : 'degraded';
    providerRegistry.crossref.lastError = (err as Error).message;
    recordAppError('search.crossref', err);
    return [];
  }
}

// ==================== HYBRID RANKER + STRICT ARABIC GATE ====================
export function rankAndFilterResearchRecords(
  records: VerifiedResearchRecord[],
  rawQuery: string,
  strictArabicOnly: boolean,
  allowTranslations = true
): { eligible: VerifiedResearchRecord[]; excluded: VerifiedResearchRecord[] } {
  const exp = expandArabicQuery(rawQuery);
  const expToks = exp.expandedTerms.flatMap((t) => tokenizeArabicForRetrieval(t));

  const docTokenMap = new Map<string, string[]>();
  const df = new Map<string, number>();
  let totalLen = 0;

  records.forEach((r) => {
    const toks = tokenizeArabicForRetrieval(r.originalTitle + ' ' + r.abstractText + ' ' + (r.publisher || ''));
    docTokenMap.set(r.id, toks);
    totalLen += toks.length;
    new Set(toks).forEach((t) => df.set(t, (df.get(t) || 0) + 1));
  });
  const avgLen = records.length ? totalLen / records.length : 1;

  const eligible: VerifiedResearchRecord[] = [];
  const excluded: VerifiedResearchRecord[] = [];

  records.forEach((r) => {
    const toks = docTokenMap.get(r.id) || [];
    const { bm25, matched } = computeBm25Score(exp.coreTokens, expToks, toks, avgLen, df, Math.max(1, records.length));
    const sem = computeTrigramCosine(exp.normalized, r.normalizedTitle + ' ' + normalizeArabicStrict(r.abstractText.slice(0, 300)));
    const exactTitleHit = r.normalizedTitle.includes(exp.normalized) ? 1.8 : 0;
    const hybrid = Number((bm25 * 0.65 + sem * 3.0 + exactTitleHit).toFixed(3));

    const reasons: string[] = [];
    if (exactTitleHit > 0) reasons.push('تطابق حرفي في العنوان');
    if (matched.length) reasons.push('تطابق معجمي BM25 (' + matched.slice(0, 4).join('، ') + ')');
    if (sem >= 0.25) reasons.push('تقارب مفهومي/ثلاثي الحروف (' + Math.round(sem * 100) + '%)');
    if (!reasons.length) reasons.push('مطابقة مرشّحة من المصدر');

    r.relevance = {
      bm25Score: bm25,
      semanticScore: Number(sem.toFixed(3)),
      hybridScore: hybrid,
      matchedTerms: matched,
      explanation: reasons.join(' + ')
    };

    // Mandatory Arabic eligibility gate (NEVER overridden by high semantic similarity!)
    if (strictArabicOnly && !passesStrictArabicGate(r.arabicAuthenticity.status, allowTranslations)) {
      excluded.push(r);
    } else {
      eligible.push(r);
    }
  });

  eligible.sort((a, b) => b.relevance.hybridScore - a.relevance.hybridScore);
  return { eligible, excluded };
}

// ==================== BUDGETED, CANCELLABLE, RESUMABLE MULTI-PROVIDER EXECUTION ====================
let activeResearchCancel = false;
let activeResearchPaused = false;

export function cancelActiveResearch(): void { activeResearchCancel = true; activeResearchPaused = false; }
export function togglePauseActiveResearch(): boolean { activeResearchPaused = !activeResearchPaused; return activeResearchPaused; }

export async function loadLastResearchCheckpoint(): Promise<ResearchSessionState | null> {
  try {
    const rec = await idbGet<{ key: string; session?: ResearchSessionState }>('kv', RESEARCH_CHECKPOINT_KEY);
    return rec?.session || null;
  } catch (_) {
    return null;
  }
}

export async function runHybridAcademicResearch(
  query: string,
  budget: SearchBudget = defaultSearchBudget(true),
  onProgress?: (msg: string, partialCount: number) => void,
  resumeFrom?: ResearchSessionState | null
): Promise<ResearchSessionState> {
  const cleanQ = String(query || '').trim();
  if (!cleanQ) throw new Error('اكتب موضوع البحث أو السؤال الأكاديمي أولاً.');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('البحث الأكاديمي الحي يتطلب اتصالاً بالإنترنت — البحث المحلي يعمل دون إنترنت من لوحة Ctrl+K.');
  }

  activeResearchCancel = false;
  activeResearchPaused = false;
  const t0 = performance.now();

  const collected: VerifiedResearchRecord[] = resumeFrom && resumeFrom.query === cleanQ ? resumeFrom.records.slice() : [];
  let completedPages = resumeFrom && resumeFrom.query === cleanQ ? resumeFrom.completedPages : 0;

  const exp = expandArabicQuery(cleanQ);
  const queries = [cleanQ];
  if (budget.queriesPerProvider > 1 && exp.expandedTerms.length) {
    queries.push(cleanQ + ' ' + exp.expandedTerms.slice(0, 2).join(' '));
  }

  const saveCheckpoint = async (excludedCnt: number, mergedCnt: number): Promise<ResearchSessionState> => {
    const session: ResearchSessionState = {
      query: cleanQ,
      strictArabicOnly: budget.strictArabicOnly,
      startedAtIso: resumeFrom?.startedAtIso || new Date().toISOString(),
      updatedAtIso: new Date().toISOString(),
      completedPages,
      paused: activeResearchPaused,
      cancelled: activeResearchCancel,
      records: collected.slice(0, budget.maxCollectedRecords),
      excludedCount: excludedCnt,
      duplicateMergedCount: mergedCnt,
      providerStatuses: getProviderConnectivityRegistry(),
      durationMs: Math.round(performance.now() - t0)
    };
    await idbPut('kv', { key: RESEARCH_CHECKPOINT_KEY, session, updatedAt: Date.now() }).catch(() => {});
    return session;
  };

  for (let qi = 0; qi < queries.length; qi++) {
    for (let pg = 1; pg <= budget.pagesPerQuery; pg++) {
      if (activeResearchCancel || collected.length >= budget.maxCollectedRecords || performance.now() - t0 > budget.totalDurationMs) {
        break;
      }
      while (activeResearchPaused && !activeResearchCancel) {
        await new Promise((r) => setTimeout(r, 250));
      }
      if (activeResearchCancel) break;

      const stepNo = qi * budget.pagesPerQuery + pg;
      if (stepNo <= completedPages) continue;

      onProgress?.('🔎 استعلام ' + (qi + 1) + ' • صفحة ' + pg + ' (OpenAlex + Crossref)...', collected.length);
      const [oaList, crList] = await Promise.all([
        fetchOpenAlexPage(queries[qi], pg, budget.perPage, budget.strictArabicOnly, budget.providerTimeoutMs),
        fetchCrossrefPage(queries[qi], pg, Math.min(10, budget.perPage), budget.providerTimeoutMs)
      ]);
      collected.push(...oaList, ...crList);
      completedPages = stepNo;
      await saveCheckpoint(0, 0);
    }
  }

  // Optional Gemini Google Search Grounding (uses ONLY user's Gemini key if configured)
  if (budget.includeGeminiGrounding && !activeResearchCancel && appState.settings.geminiKey?.trim()) {
    onProgress?.('🌐 إضافة نتائج Google Search الموثّقة عبر Gemini...', collected.length);
    providerRegistry.gemini_grounding.realRequestExecuted = true;
    providerRegistry.gemini_grounding.lastTestedIso = new Date().toISOString();
    try {
      const gRes = await runGroundedWebResearch(cleanQ);
      providerRegistry.gemini_grounding.realResponseReceived = true;
      providerRegistry.gemini_grounding.status = 'operational';
      providerRegistry.gemini_grounding.lastError = undefined;

      gRes.sources.slice(0, 8).forEach((src, i) => {
        const arCheck = verifyArabicDocument({
          title: src.title,
          abstractText: i === 0 ? gRes.answerMarkdown.slice(0, 320) : '',
          declaredLanguage: 'ar'
        });
        collected.push({
          id: 'gm_' + Date.now().toString(36) + '_' + i,
          originalTitle: src.title,
          normalizedTitle: normalizeArabicStrict(src.title),
          authors: [],
          abstractText: i === 0 ? gRes.answerMarkdown : 'مرجع ويب موثّق عبر Google Search Grounding.',
          documentUrl: src.uri,
          sourceUrl: src.uri,
          sourceId: src.uri,
          primaryProvider: 'gemini_grounding',
          retrievedAtIso: gRes.timestampIso,
          provenanceLinks: [{ provider: 'gemini_grounding', sourceId: src.uri, sourceUrl: src.uri, retrievedAtIso: gRes.timestampIso }],
          metadataConflicts: [],
          relevance: { bm25Score: 0, semanticScore: 0, hybridScore: 0, matchedTerms: [], explanation: '' },
          arabicAuthenticity: arCheck,
          academicQuality: {
            level: 'unverified',
            hasDoi: false,
            publicationType: 'web-source',
            evidenceNote: 'مصدر ويب حي عبر Google Search (يتطلب تقييماً أكاديمياً مستقلاً)'
          },
          bibliographicVerification: 'web_grounded_only',
          fullTextAvailability: 'html_page',
          downloadPermission: 'publisher_site'
        });
      });
    } catch (err) {
      providerRegistry.gemini_grounding.status = 'degraded';
      providerRegistry.gemini_grounding.lastError = (err as Error).message;
    }
  } else if (!appState.settings.geminiKey?.trim()) {
    providerRegistry.gemini_grounding.status = 'auth_required';
  }

  const { unique, mergedCount } = deduplicateResearchRecords(collected);
  const { eligible, excluded } = rankAndFilterResearchRecords(
    unique,
    cleanQ,
    budget.strictArabicOnly,
    budget.allowArabicTranslations
  );

  collected.length = 0;
  collected.push(...eligible.slice(0, budget.maxCollectedRecords));
  return await saveCheckpoint(excluded.length, mergedCount);
}

// ==================== REAL CITATION RELATIONSHIP DISCOVERY (ZERO FABRICATION!) ====================
export async function fetchCitationNeighbors(
  record: VerifiedResearchRecord,
  mode: 'cited_by' | 'references' = 'cited_by'
): Promise<VerifiedResearchRecord[]> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('استكشاف الاستشهادات يتطلب اتصالاً بالإنترنت.');
  }
  if (mode === 'cited_by' && record.citedByApiUrl) {
    const res = await fetchTimeout(record.citedByApiUrl + '&per-page=8', { method: 'GET' }, 12000);
    if (!res.ok) throw new Error('تعذّر جلب الأبحاث المستشهدة (HTTP ' + res.status + ').');
    const data = (await res.json()) as { results?: Array<{ id?: string; display_name?: string; publication_year?: number; language?: string; doi?: string; cited_by_count?: number; abstract_inverted_index?: Record<string, number[]> }> };
    const now = new Date().toISOString();
    return (data.results || []).map((w) => {
      const title = String(w.display_name || '').trim();
      const abs = reconstructOpenAlexAbstract(w.abstract_inverted_index);
      return {
        id: 'cit_' + String(w.id || Math.random()).slice(-12),
        doi: w.doi ? String(w.doi).replace(/^https?:\/\/doi\.org\//i, '') : undefined,
        originalTitle: title || 'عمل مستشهد',
        normalizedTitle: normalizeArabicStrict(title),
        authors: [],
        year: w.publication_year,
        abstractText: abs,
        sourceUrl: String(w.id || ''),
        sourceId: String(w.id || ''),
        primaryProvider: 'openalex',
        retrievedAtIso: now,
        provenanceLinks: [{ provider: 'openalex', sourceId: String(w.id || ''), sourceUrl: String(w.id || ''), retrievedAtIso: now }],
        metadataConflicts: [],
        relevance: { bm25Score: 0, semanticScore: 0, hybridScore: 0, matchedTerms: [], explanation: 'اكتُشف عبر سلسلة الاستشهاد الحقيقية (OpenAlex cited_by)' },
        arabicAuthenticity: verifyArabicDocument({ title, abstractText: abs, declaredLanguage: w.language || '' }),
        academicQuality: {
          level: (w.cited_by_count || 0) >= 5 ? 'high' : 'moderate',
          citedByCount: w.cited_by_count,
          hasDoi: Boolean(w.doi),
          publicationType: 'citing-work',
          evidenceNote: 'مستشهد بهذا المرجع (' + (w.cited_by_count || 0) + ' استشهاد)'
        },
        bibliographicVerification: 'single_provider_structured',
        fullTextAvailability: 'metadata_only',
        downloadPermission: 'unknown'
      };
    });
  }
  return [];
}
