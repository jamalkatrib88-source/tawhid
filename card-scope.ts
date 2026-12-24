export type ExtractionMode = 'literal' | 'guided' | 'bilingual_gloss';

export interface ExtractedSegment {
  id: string;
  kind: 'lesson' | 'paragraph' | 'rule' | 'example';
  title: string;
  excerpt: string;
  text: string;
  pageHint?: string;
}

export interface CardScopeConfig {
  bookLabel: string;
  lessonOrTopic: string;
  selectedSegmentIds: string[];
  pageStart?: number;
  pageEnd?: number;
  lineStart?: number;
  lineEnd?: number;
  anchorStart?: string;
  anchorEnd?: string;
  strictScope: boolean;
  extractionMode: ExtractionMode;
  vocalizeArabic: boolean;
  includeSourceQuote: boolean;
}

export interface IndexedLine {
  lineNo: number;
  text: string;
}

export interface ScopedSliceResult {
  scopedText: string;
  selectedLines: IndexedLine[];
  totalLines: number;
  scopeSummary: string;
  warnings: string[];
}

const PAGE_SPLIT_RE = /(?:^|\n)\s*(?:---\s*صفحة\s*(\d+)\s*---|\[صفحة\s*(\d+)\]|صفحة\s*(\d+)\s*:)/gi;
const HEADING_RE = /^(?:الدرس|الوحدة|الفصل|الباب|الفقرة|أولاً|ثانياً|ثالثاً|رابعاً|خامساً|قاعدة|مفهوم|تعريف|ملاحظة|أنواع|أحكام|شروط|أركان|فوائد|مثال|تطبيق|\d+[\-\.\)]\s+)/;

export function splitTextIntoPages(raw: string): Array<{ page: number; text: string }> {
  const txt = String(raw || '').replace(/\r\n?/g, '\n').trim();
  if (!txt) return [];
  const markers: Array<{ index: number; page: number; matchLen: number }> = [];
  let m: RegExpExecArray | null;
  PAGE_SPLIT_RE.lastIndex = 0;
  while ((m = PAGE_SPLIT_RE.exec(txt)) !== null) {
    const pNum = Number(m[1] || m[2] || m[3] || 0);
    if (pNum > 0) markers.push({ index: m.index, page: pNum, matchLen: m[0].length });
  }
  if (!markers.length) return [{ page: 1, text: txt }];

  const pages: Array<{ page: number; text: string }> = [];
  for (let i = 0; i < markers.length; i++) {
    const cur = markers[i];
    const nextIdx = i + 1 < markers.length ? markers[i + 1].index : txt.length;
    const body = txt.slice(cur.index + cur.matchLen, nextIdx).trim();
    if (body) pages.push({ page: cur.page, text: body });
  }
  return pages.length ? pages : [{ page: 1, text: txt }];
}

export function indexLinesWithNumbers(text: string): IndexedLine[] {
  return String(text || '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line, i) => ({ lineNo: i + 1, text: line }));
}

export function formatNumberedLinesPreview(lines: IndexedLine[], maxLines = 80): string {
  return lines
    .slice(0, maxLines)
    .map((l) => `[س${String(l.lineNo).padStart(2, '0')}] ${l.text}`)
    .join('\n');
}

export function extractLocalSegmentsFromText(raw: string): ExtractedSegment[] {
  const txt = String(raw || '').replace(/\r\n?/g, '\n').trim();
  if (!txt) return [];

  const blocks = txt.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const segments: ExtractedSegment[] = [];

  if (blocks.length >= 2) {
    blocks.slice(0, 40).forEach((blk, idx) => {
      const lines = blk.split('\n').map((l) => l.trim()).filter(Boolean);
      const first = lines[0] || '';
      const isLesson = /^(?:الدرس|الوحدة|الفصل|الباب)/.test(first);
      const isRule = /^(?:قاعدة|تعريف|حكم|أحكام|شروط|أركان)/.test(first);
      const isEx = /^(?:مثال|تطبيق|تدريب)/.test(first);
      const title = first.length <= 58 ? first : first.split(/\s+/).slice(0, 7).join(' ') + '...';
      const body = lines.join('\n');
      segments.push({
        id: 'seg_' + (idx + 1),
        kind: isLesson ? 'lesson' : isRule ? 'rule' : isEx ? 'example' : 'paragraph',
        title,
        excerpt: body.slice(0, 120) + (body.length > 120 ? '…' : ''),
        text: body
      });
    });
    return segments;
  }

  const lines = indexLinesWithNumbers(txt);
  let curTitle = 'الفقرة 1';
  let curBuf: string[] = [];
  let count = 0;

  const flush = () => {
    if (!curBuf.length) return;
    count++;
    const body = curBuf.join('\n');
    segments.push({
      id: 'seg_' + count,
      kind: /^(?:الدرس|الوحدة|الفصل)/.test(curTitle) ? 'lesson' : 'paragraph',
      title: curTitle,
      excerpt: body.slice(0, 120) + (body.length > 120 ? '…' : ''),
      text: body
    });
    curBuf = [];
  };

  for (const ln of lines) {
    if (HEADING_RE.test(ln.text) && curBuf.length >= 2) {
      flush();
      curTitle = ln.text.slice(0, 58);
      curBuf.push(ln.text);
    } else {
      if (!curBuf.length) {
        curTitle = ln.text.length <= 54 ? ln.text : 'الفقرة ' + (count + 1);
      }
      curBuf.push(ln.text);
      if (curBuf.length >= 5) flush();
    }
  }
  flush();
  return segments.slice(0, 40);
}

function normArSoft(s: string): string {
  return String(s || '')
    .replace(/[\u064B-\u065F\u0670\u0640*]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function applyCardScopeSlice(
  rawSource: string,
  scope: CardScopeConfig,
  segments: ExtractedSegment[] = []
): ScopedSliceResult {
  const warnings: string[] = [];
  const scopeParts: string[] = [];

  if (scope.bookLabel?.trim()) scopeParts.push(`المرجع: ${scope.bookLabel.trim()}`);

  if (scope.selectedSegmentIds?.length && segments.length) {
    const picked = segments.filter((s) => scope.selectedSegmentIds.includes(s.id));
    if (picked.length) {
      const combined = picked.map((s) => `【${s.title}】\n${s.text}`).join('\n\n');
      const lines = indexLinesWithNumbers(combined);
      const titles = picked.map((s) => s.title).slice(0, 3).join(' + ');
      scopeParts.push(`المحدد: ${titles}${picked.length > 3 ? ` (+${picked.length - 3})` : ''}`);
      return {
        scopedText: lines.map((l) => `[س${l.lineNo}] ${l.text}`).join('\n'),
        selectedLines: lines,
        totalLines: lines.length,
        scopeSummary: scopeParts.join(' • '),
        warnings
      };
    }
  }

  let poolText = String(rawSource || '').replace(/\r\n?/g, '\n').trim();
  const topicQ = (scope.lessonOrTopic || '').trim();
  if (topicQ) {
    scopeParts.push(`الدرس/الفقرة: «${topicQ}»`);
    const nq = normArSoft(topicQ);
    if (segments.length) {
      const matchedSegs = segments.filter((s) => normArSoft(s.title + ' ' + s.text).includes(nq));
      if (matchedSegs.length) {
        poolText = matchedSegs.map((s) => `【${s.title}】\n${s.text}`).join('\n\n');
      }
    } else if (poolText) {
      const blocks = poolText.split(/\n{2,}/).filter(Boolean);
      const matchedBlocks = blocks.filter((b) => normArSoft(b).includes(nq));
      if (matchedBlocks.length) {
        poolText = matchedBlocks.join('\n\n');
      }
    }
  }

  const pages = splitTextIntoPages(poolText);
  const pStart = scope.pageStart && scope.pageStart > 0 ? Math.floor(scope.pageStart) : undefined;
  const pEnd = scope.pageEnd && scope.pageEnd > 0 ? Math.max(pStart || 1, Math.floor(scope.pageEnd)) : pStart;
  if (pStart) {
    const matchedPages = pages.filter((p) => p.page >= pStart && p.page <= (pEnd || pStart));
    if (matchedPages.length) {
      poolText = matchedPages.map((p) => p.text).join('\n\n');
      scopeParts.push(pEnd && pEnd !== pStart ? `ص ${pStart}–${pEnd}` : `ص ${pStart}`);
    } else {
      scopeParts.push(`ص ${pStart}`);
    }
  }

  let lines = indexLinesWithNumbers(poolText);
  const totalLines = lines.length;

  const startAnchor = (scope.anchorStart || '').trim();
  const endAnchor = (scope.anchorEnd || '').trim();
  if (startAnchor && lines.length) {
    const nStart = normArSoft(startAnchor);
    const sIdx = lines.findIndex((l) => normArSoft(l.text).includes(nStart));
    if (sIdx >= 0) {
      let eIdx = lines.length - 1;
      if (endAnchor) {
        const nEnd = normArSoft(endAnchor);
        const foundEnd = lines.findIndex((l, i) => i >= sIdx && normArSoft(l.text).includes(nEnd));
        if (foundEnd >= 0) eIdx = foundEnd;
        else warnings.push('لم يُعثر على عبارة النهاية بعد البداية؛ أُكمل حتى نهاية المقطع.');
      }
      lines = lines.slice(sIdx, eIdx + 1);
      scopeParts.push(`من «${startAnchor.slice(0, 22)}»`);
    } else {
      warnings.push('لم تطابق عبارة البداية نصاً حرفياً؛ سيتولاها الذكاء عند التوليد من الملف.');
    }
  }

  const lStart = scope.lineStart && scope.lineStart > 0 ? Math.floor(scope.lineStart) : undefined;
  const lEnd = scope.lineEnd && scope.lineEnd > 0 ? Math.max(lStart || 1, Math.floor(scope.lineEnd)) : lStart;
  if (lStart && lines.length) {
    const sliced = lines.filter((l) => l.lineNo >= lStart && l.lineNo <= (lEnd || lStart));
    if (sliced.length) {
      lines = sliced;
      scopeParts.push(lEnd && lEnd !== lStart ? `الأسطر ${lStart}–${lEnd}` : `السطر ${lStart}`);
    }
  }

  const scopedText = lines.map((l) => `[س${l.lineNo}] ${l.text}`).join('\n');
  return {
    scopedText,
    selectedLines: lines,
    totalLines,
    scopeSummary: scopeParts.length ? scopeParts.join(' • ') : 'كامل النص أو الملف المرفق',
    warnings
  };
}

export function verifyCardScopeGrounding(
  quoteOrText: string,
  scopedSourceText: string
): { grounded: boolean; score: number } {
  const norm = (s: string) =>
    normArSoft(s).replace(/[^\u0600-\u06FFa-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const src = norm(scopedSourceText);
  const tokens = norm(quoteOrText).split(' ').filter((w) => w.length >= 3);
  if (!src || !tokens.length) return { grounded: false, score: 0 };
  const hits = tokens.filter((t) => src.includes(t)).length;
  const score = hits / tokens.length;
  return { grounded: score >= 0.38, score: Number(score.toFixed(2)) };
}

export function defaultCardScope(): CardScopeConfig {
  return {
    bookLabel: '',
    lessonOrTopic: '',
    selectedSegmentIds: [],
    pageStart: undefined,
    pageEnd: undefined,
    lineStart: undefined,
    lineEnd: undefined,
    anchorStart: '',
    anchorEnd: '',
    strictScope: true,
    extractionMode: 'literal',
    vocalizeArabic: false,
    includeSourceQuote: true
  };
}
