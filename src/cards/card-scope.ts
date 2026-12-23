export type ExtractionMode = 'literal' | 'guided' | 'bilingual_gloss';

export interface CardScopeConfig {
  bookLabel: string;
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

export function formatNumberedLinesPreview(lines: IndexedLine[], maxLines = 120): string {
  return lines
    .slice(0, maxLines)
    .map((l) => `[س${String(l.lineNo).padStart(2, '0')}] ${l.text}`)
    .join('\n');
}

export function applyCardScopeSlice(rawSource: string, scope: CardScopeConfig): ScopedSliceResult {
  const warnings: string[] = [];
  const pages = splitTextIntoPages(rawSource);
  let poolText = String(rawSource || '').replace(/\r\n?/g, '\n').trim();
  const scopeParts: string[] = [];

  if (scope.bookLabel?.trim()) scopeParts.push(`الكتاب: ${scope.bookLabel.trim()}`);

  const pStart = scope.pageStart && scope.pageStart > 0 ? Math.floor(scope.pageStart) : undefined;
  const pEnd = scope.pageEnd && scope.pageEnd > 0 ? Math.max(pStart || 1, Math.floor(scope.pageEnd)) : pStart;

  if (pStart) {
    const matchedPages = pages.filter((p) => p.page >= pStart && p.page <= (pEnd || pStart));
    if (matchedPages.length) {
      poolText = matchedPages.map((p) => p.text).join('\n\n');
      scopeParts.push(pEnd && pEnd !== pStart ? `الصفحات ${pStart}–${pEnd}` : `صفحة ${pStart}`);
    } else if (pages.length === 1) {
      scopeParts.push(`صفحة ${pStart} (مرجع يدوي)`);
      warnings.push('لم تُعثر على فواصل صفحات صريحة في النص؛ تم استخدام النص المرفق كمرجع.');
    } else {
      warnings.push(`لم تُطابق الصفحة ${pStart} أي مقطع مفهرس؛ تم الرجوع للنص الكامل للمراجعة.`);
    }
  }

  let lines = indexLinesWithNumbers(poolText);
  const totalLines = lines.length;

  const startAnchor = (scope.anchorStart || '').trim();
  const endAnchor = (scope.anchorEnd || '').trim();
  if (startAnchor) {
    const sIdx = lines.findIndex((l) => l.text.includes(startAnchor));
    if (sIdx >= 0) {
      let eIdx = lines.length - 1;
      if (endAnchor) {
        const foundEnd = lines.findIndex((l, i) => i >= sIdx && l.text.includes(endAnchor));
        if (foundEnd >= 0) eIdx = foundEnd;
        else warnings.push('لم يُعثر على عبارة النهاية بعد عبارة البداية؛ أُكمل حتى نهاية المقطع.');
      }
      lines = lines.slice(sIdx, eIdx + 1);
      scopeParts.push(`من «${startAnchor.slice(0, 24)}»`);
    } else {
      warnings.push('لم يُعثر على عبارة البداية حرفياً في النطاق المحدد.');
    }
  }

  const lStart = scope.lineStart && scope.lineStart > 0 ? Math.floor(scope.lineStart) : undefined;
  const lEnd = scope.lineEnd && scope.lineEnd > 0 ? Math.max(lStart || 1, Math.floor(scope.lineEnd)) : lStart;
  if (lStart && lines.length) {
    const sliced = lines.filter((l) => l.lineNo >= lStart && l.lineNo <= (lEnd || lStart));
    if (sliced.length) {
      lines = sliced;
      scopeParts.push(lEnd && lEnd !== lStart ? `الأسطر ${lStart}–${lEnd}` : `السطر ${lStart}`);
    } else {
      warnings.push(`نطاق الأسطر ${lStart}–${lEnd || lStart} خارج حدود المقطع المتاح (${lines.length} سطر).`);
    }
  }

  const scopedText = lines.map((l) => `[س${l.lineNo}] ${l.text}`).join('\n');
  return {
    scopedText,
    selectedLines: lines,
    totalLines,
    scopeSummary: scopeParts.length ? scopeParts.join(' • ') : 'النطاق الكامل المحدد',
    warnings
  };
}

export function verifyCardScopeGrounding(
  quoteOrText: string,
  scopedSourceText: string
): { grounded: boolean; score: number } {
  const norm = (s: string) =>
    String(s || '')
      .replace(/[\u064B-\u065F\u0670\u0640*]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[^\u0600-\u06FFa-zA-Z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const src = norm(scopedSourceText);
  const tokens = norm(quoteOrText)
    .split(' ')
    .filter((w) => w.length >= 3);
  if (!src || !tokens.length) return { grounded: false, score: 0 };
  const hits = tokens.filter((t) => src.includes(t)).length;
  const score = hits / tokens.length;
  return { grounded: score >= 0.4, score: Number(score.toFixed(2)) };
}

export function defaultCardScope(): CardScopeConfig {
  return {
    bookLabel: '',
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
