export type ExtractionMode = 'literal' | 'summary' | 'qa';

export interface ExtractedSegment {
  id: string;
  title: string;
  kind: 'lesson' | 'paragraph' | 'rule';
  excerpt: string;
  body: string;
  pageHint?: string;
}

export interface CardScopeConfig {
  lessonOrTopic: string;
  pageStart?: number;
  pageEnd?: number;
  extractionMode: ExtractionMode;
  strictScope: boolean;
  vocalizeArabic: boolean;
  selectedSegmentIds: string[];
}

export function defaultCardScope(): CardScopeConfig {
  return {
    lessonOrTopic: '',
    extractionMode: 'literal',
    strictScope: true,
    vocalizeArabic: false,
    selectedSegmentIds: []
  };
}

export function extractLocalSegmentsFromText(rawText: string): ExtractedSegment[] {
  const clean = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!clean) return [];
  const blocks = clean.split(/\n{2,}/).map((b) => b.trim()).filter((b) => b.length >= 12);
  const segs: ExtractedSegment[] = [];
  blocks.slice(0, 18).forEach((blk, idx) => {
    const lines = blk.split('\n').map((l) => l.trim()).filter(Boolean);
    const first = lines[0] || ('فقرة ' + (idx + 1));
    const isLesson = /^(الدرس|الوحدة|الفصل|الباب|المبحث|أولاً|ثانياً|ثالثاً)/.test(first) || first.length <= 42;
    const isRule = /قاعدة|تعريف|حكم|قانون|ملاحظة/.test(first);
    const title = first.replace(/^[\d\-•*#\.\)\s]+/, '').slice(0, 56) || ('فقرة ' + (idx + 1));
    const body = lines.join('\n');
    const pageMatch = body.match(/(?:صفحة|ص\.?)\s*(\d+)/);
    segs.push({
      id: 'SEG_' + (idx + 1),
      title,
      kind: isRule ? 'rule' : (isLesson ? 'lesson' : 'paragraph'),
      excerpt: body.replace(/\s+/g, ' ').slice(0, 110),
      body,
      pageHint: pageMatch ? ('ص ' + pageMatch[1]) : undefined
    });
  });
  return segs;
}

export function applyCardScopeSlice(
  rawText: string,
  scope: CardScopeConfig,
  segments: ExtractedSegment[]
): { effectiveText: string; scopeSummary: string } {
  const picked = segments.filter((s) => scope.selectedSegmentIds.includes(s.id));
  if (picked.length) {
    return {
      effectiveText: picked.map((s) => s.title + '\n' + s.body).join('\n\n'),
      scopeSummary: 'محدّد: ' + picked.map((s) => s.title).slice(0, 2).join(' + ') + (picked.length > 2 ? (' (+' + (picked.length - 2) + ')') : '')
    };
  }
  const parts: string[] = [];
  if (scope.lessonOrTopic.trim()) parts.push('الدرس: ' + scope.lessonOrTopic.trim());
  if (scope.pageStart || scope.pageEnd) {
    parts.push('الصفحات: ' + (scope.pageStart || '?') + '–' + (scope.pageEnd || scope.pageStart || '?'));
  }
  const modeAr = scope.extractionMode === 'qa' ? 'سؤال وجواب' : (scope.extractionMode === 'summary' ? 'تلخيص مركّز' : 'التزام حرفي بالمصدر');
  parts.push(modeAr);
  return {
    effectiveText: String(rawText || '').trim(),
    scopeSummary: parts.join(' • ')
  };
}
