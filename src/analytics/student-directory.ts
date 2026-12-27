import { getDeviceSafeMaxSide } from '../core/safe-capture';
import { appState, DEFAULTS, esc, getActiveLevelMeta, normAr, resolveGradeLabel } from '../core/state';
import { roundRect } from '../studio/renderer';
import { shareBase64File, toast, triggerBlobDownload } from '../core/native-bridge';
import type { ExamRecord, LevelId, StudentResult } from '../core/types';

export interface CumulativeStudentRow {
  norm: string;
  displayName: string;
  levelId: LevelId;
  examCount: number;
  avgPct: number;
  totalScore: number;
  totalMax: number;
  totalViolations: number;
  avgTimeSec: number;
  byExam: Record<string, { score: number; totalPoints: number; percentage: number }>;
  submissions: StudentResult[];
}

export interface TypoSuggestion {
  a: CumulativeStudentRow;
  b: CumulativeStudentRow;
  distance: number;
  reason: string;
}

export function levenshtein(a: string, b: string): number {
  const s = a || '';
  const t = b || '';
  if (s === t) return 0;
  if (!s.length) return t.length;
  if (!t.length) return s.length;
  const v0 = new Array<number>(t.length + 1);
  const v1 = new Array<number>(t.length + 1);
  for (let i = 0; i <= t.length; i++) v0[i] = i;
  for (let i = 0; i < s.length; i++) {
    v1[0] = i + 1;
    for (let j = 0; j < t.length; j++) {
      const cost = s[i] === t[j] ? 0 : 1;
      v1[j + 1] = Math.min(v1[j] + 1, v0[j + 1] + 1, v0[j] + cost);
    }
    for (let j = 0; j <= t.length; j++) v0[j] = v1[j];
  }
  return v0[t.length];
}

export function isSuspiciousLegacyResult(r: StudentResult): boolean {
  const nm = String(r?.studentName || '').trim();
  if (!nm || nm.length < 2) return true;
  if (/^(undefined|null|nan|test|demo)$/i.test(nm)) return true;
  const pct = Number(r?.percentage);
  if (!Number.isFinite(pct) || pct < 0 || pct > 105) return true;
  return false;
}

let cachedDirRef: StudentResult[] | null = null;
let cachedDirLen = -1;
let cachedDirOverrideSig = '';
let cachedDirExclude = true;
let cachedDirRows: CumulativeStudentRow[] = [];

export function buildCumulativeDirectory(
  results: StudentResult[],
  sortBy: 'name' | 'avg' | 'count' = 'name',
  searchQuery = '',
  excludeCorruptLegacy = true
): CumulativeStudentRow[] {
  const ovSig = Object.entries(appState.levelOverrides || {}).map(([k, v]) => k + ':' + v).join('|');
  const firstId = results[0]?.submissionId || '';
  const lastId = results[results.length - 1]?.submissionId || '';
  const cacheSig = ovSig + '#' + firstId + '#' + lastId;

  let rows: CumulativeStudentRow[];
  if (
    cachedDirRef === results &&
    cachedDirLen === results.length &&
    cachedDirExclude === excludeCorruptLegacy &&
    cachedDirOverrideSig === cacheSig
  ) {
    rows = cachedDirRows;
  } else {
    const map: Record<string, CumulativeStudentRow> = {};
  results.forEach((r) => {
    if (excludeCorruptLegacy && isSuspiciousLegacyResult(r)) return;
    const nm = normAr(r.studentName);
    if (!nm) return;
    if (!map[nm]) {
      map[nm] = {
        norm: nm,
        displayName: String(r.studentName || '').trim(),
        levelId: (appState.levelOverrides[nm] || r.levelId || 'L2') as LevelId,
        examCount: 0,
        avgPct: 0,
        totalScore: 0,
        totalMax: 0,
        totalViolations: 0,
        avgTimeSec: 0,
        byExam: {},
        submissions: []
      };
    }
    const row = map[nm];
    row.submissions.push(r);
    if (r.levelId && !appState.levelOverrides[nm]) row.levelId = r.levelId as LevelId;
    const prev = row.byExam[r.examId];
    const pct = Number(r.percentage) || 0;
    if (!prev || pct >= prev.percentage) {
      row.byExam[r.examId] = {
        score: Number(r.score) || 0,
        totalPoints: Number(r.totalPoints) || 0,
        percentage: pct
      };
    }
  });

    rows = Object.values(map).map((row) => {
    const examsVals = Object.values(row.byExam);
    row.examCount = examsVals.length;
    row.totalScore = examsVals.reduce((s, e) => s + e.score, 0);
    row.totalMax = examsVals.reduce((s, e) => s + e.totalPoints, 0);
    row.avgPct = row.examCount
      ? Math.round(examsVals.reduce((s, e) => s + e.percentage, 0) / row.examCount)
      : 0;
    row.totalViolations = row.submissions.reduce((s, r) => s + (Number(r.violations) || 0), 0);
    row.avgTimeSec = row.submissions.length
      ? Math.round(
          row.submissions.reduce((s, r) => s + (Number(r.timeSpentSec) || 0), 0) /
            row.submissions.length
        )
      : 0;
      return row;
    });
    cachedDirRef = results;
    cachedDirLen = results.length;
    cachedDirExclude = excludeCorruptLegacy;
    cachedDirOverrideSig = cacheSig;
    cachedDirRows = rows;
  }

  const q = normAr(searchQuery);
  const filtered = q ? rows.filter((r) => r.norm.includes(q)) : rows.slice();

  if (sortBy === 'avg') {
    filtered.sort((a, b) => (b.avgPct - a.avgPct) || a.displayName.localeCompare(b.displayName, 'ar'));
  } else if (sortBy === 'count') {
    filtered.sort((a, b) => (b.examCount - a.examCount) || (b.avgPct - a.avgPct));
  } else {
    filtered.sort((a, b) => a.displayName.localeCompare(b.displayName, 'ar'));
  }
  return filtered;
}

function normalizeArabicCompound(norm: string): string {
  return String(norm || '')
    .replace(/(^|\s)عبد\s+/g, '$1عبد')
    .replace(/(^|\s)ابو\s+/g, '$1ابو')
    .replace(/(^|\s)ام\s+/g, '$1ام')
    .replace(/\s+الدين(?=\s|$)/g, 'الدين')
    .replace(/\s+الاسلام(?=\s|$)/g, 'الاسلام')
    .replace(/\s+الله(?=\s|$)/g, 'الله')
    .replace(/\s+العابدين(?=\s|$)/g, 'العابدين')
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectNearDuplicateStudents(rows: CumulativeStudentRow[]): TypoSuggestion[] {
  const out: TypoSuggestion[] = [];
  const cap = Math.min(rows.length, 400);
  const pre = rows.slice(0, cap).map((r) => {
    const comp = normalizeArabicCompound(r.norm);
    const words = comp.split(' ').filter(Boolean);
    return { row: r, compact: comp.replace(/\s+/g, ''), words };
  });

  for (let i = 0; i < pre.length; i++) {
    for (let j = i + 1; j < pre.length; j++) {
      const pa = pre[i];
      const pb = pre[j];
      if (pa.compact.length < 3 || pb.compact.length < 3) continue;

      if (pa.compact === pb.compact) {
        out.push({ a: pa.row, b: pb.row, distance: 0, reason: 'اختلاف مسافات أو أسماء مركّبة' });
        continue;
      }

      const lenDiff = Math.abs(pa.compact.length - pb.compact.length);
      if (lenDiff <= 2) {
        const d = levenshtein(pa.compact, pb.compact);
        if (d >= 1 && d <= 2) {
          out.push({ a: pa.row, b: pb.row, distance: d, reason: d === 1 ? 'فرق حرف واحد' : 'فرق حرفين' });
          continue;
        }
      }

      const wa = pa.words;
      const wb = pb.words;
      if (wa.length >= 2 && wb.length >= 2) {
        const firstClose = wa[0] === wb[0] || (wa[0].length >= 3 && wb[0].length >= 3 && levenshtein(wa[0], wb[0]) <= 1);
        const lastClose =
          wa[wa.length - 1] === wb[wb.length - 1] ||
          (wa[wa.length - 1].length >= 3 && wb[wb.length - 1].length >= 3 && levenshtein(wa[wa.length - 1], wb[wb.length - 1]) <= 1);
        if (firstClose && lastClose) {
          out.push({ a: pa.row, b: pb.row, distance: 1, reason: 'نفس الاسم الأول والأخير (اختلاف اسم الأب)' });
          continue;
        }
        if (wa.length === wb.length && wa.slice().sort().join(' ') === wb.slice().sort().join(' ')) {
          out.push({ a: pa.row, b: pb.row, distance: 1, reason: 'تبديل ترتيب الكلمات' });
          continue;
        }
        const shorter = wa.length < wb.length ? wa : wb;
        const longer = wa.length < wb.length ? wb : wa;
        if (shorter.length >= 2 && shorter.every((w) => longer.includes(w))) {
          out.push({ a: pa.row, b: pb.row, distance: 2, reason: 'اسم ثنائي مطابق لاسم ثلاثي' });
          continue;
        }
      }
      if (out.length >= 60) break;
    }
    if (out.length >= 60) break;
  }
  out.sort((x, y) => x.distance - y.distance);
  return out;
}

function getRelevantExamsForDirectory(exams: ExamRecord[], results: StudentResult[]): Array<{ examId: string; title: string }> {
  const seen = new Map<string, string>();
  exams.forEach((ex) => {
    if (results.some((r) => r.examId === ex.examId)) {
      seen.set(ex.examId, ex.title || ex.examId);
    }
  });
  results.forEach((r) => {
    if (!seen.has(r.examId)) seen.set(r.examId, r.examTitle || r.examId);
  });
  return Array.from(seen.entries()).map(([examId, title]) => ({ examId, title }));
}

export function exportCumulativeGradebookPdf(
  rows: CumulativeStudentRow[],
  exams: ExamRecord[],
  results: StudentResult[]
): void {
  if (!rows.length) {
    toast('لا توجد بيانات طلاب لتصدير الكشف التراكمي.');
    return;
  }
  const exCols = getRelevantExamsForDirectory(exams, results);
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const metas = getActiveLevelMeta();
  const lvName = (id: LevelId) => metas.find((m) => m.id === id)?.label || id;
  const today = new Date().toLocaleDateString('ar-SY', { year: 'numeric', month: 'long', day: 'numeric' });
  const classAvg = Math.round(rows.reduce((s, r) => s + r.avgPct, 0) / rows.length);
  const passCount = rows.filter((r) => r.avgPct >= passMark).length;

  const examTh = exCols.map((e) => '<th>' + esc(e.title.slice(0, 22)) + '</th>').join('');
  const bodyRows = rows
    .map((r, idx) => {
      const cells = exCols
        .map((e) => {
          const rec = r.byExam[e.examId];
          if (!rec) return '<td class="miss">—</td>';
          const cls = rec.percentage >= 85 ? 'ok' : rec.percentage >= passMark ? 'mid' : 'bad';
          return '<td class="' + cls + '">' + rec.percentage + '%<br><small>' + rec.score + '/' + rec.totalPoints + '</small></td>';
        })
        .join('');
      const stCls = r.avgPct >= passMark ? 'ok' : 'bad';
      return (
        '<tr>' +
        '<td>' + (idx + 1) + '</td>' +
        '<td class="nm">' + esc(r.displayName) + '</td>' +
        '<td>' + esc(lvName(r.levelId)) + '</td>' +
        cells +
        '<td><strong>' + r.examCount + ' / ' + exCols.length + '</strong></td>' +
        '<td class="' + stCls + '"><strong>' + r.avgPct + '%</strong></td>' +
        '<td>' + esc(resolveGradeLabel(r.avgPct)) + '</td>' +
        '</tr>'
      );
    })
    .join('');

  const html =
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>الكشف التراكمي الشامل للطلاب</title>' +
    '<style>@page{size:A4 landscape;margin:10mm;}body{font-family:Cairo,Tahoma,sans-serif;color:#0F172A;margin:0;padding:12px;background:#fff;}' +
    '.hd{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0B1F3A;padding-bottom:8px;margin-bottom:12px;}' +
    '.hd h1{margin:0;font-size:20px;color:#0B1F3A;}.hd p{margin:4px 0 0;font-size:12px;color:#475569;}' +
    '.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px;}' +
    '.kpi{border:1px solid #CBD5E1;border-radius:8px;padding:7px;text-align:center;background:#F8FAFC;}' +
    '.kpi b{display:block;font-size:17px;color:#0B1F3A;}.kpi span{font-size:11px;color:#64748B;}' +
    'table{width:100%;border-collapse:collapse;font-size:11.5px;}th,td{border:1px solid #CBD5E1;padding:5px 6px;text-align:center;}' +
    'th{background:#0B1F3A;color:#fff;font-weight:800;}td.nm{text-align:right;font-weight:900;white-space:nowrap;}' +
    'tr:nth-child(even){background:#F8FAFC;}td.ok{color:#059669;font-weight:800;}td.mid{color:#2563EB;font-weight:800;}td.bad{color:#DC2626;font-weight:800;}td.miss{color:#94A3B8;}' +
    'footer{margin-top:14px;display:flex;justify-content:space-between;border-top:1.5px solid #CBD5E1;padding-top:8px;font-size:12px;font-weight:800;}' +
    '.no-print{margin-bottom:10px;text-align:center;}@media print{.no-print{display:none;}}' +
    '</style></head><body>' +
    '<div class="no-print"><button onclick="window.print()" style="padding:9px 24px;background:#0B1F3A;color:#fff;border:none;border-radius:8px;font-family:inherit;font-weight:800;cursor:pointer;">🖨️ طباعة الكشف الشامل / حفظ PDF بدقة لا نهائية</button></div>' +
    '<div class="hd"><div><h1>' + esc(appState.settings.schoolName || DEFAULTS.schoolName) + ' — كشف العلامات التراكمي الشامل (جميع الاختبارات)</h1>' +
    '<p>التاريخ: ' + esc(today) + ' • عدد الاختبارات: ' + exCols.length + ' • درجة النجاح: ' + passMark + '%</p></div>' +
    '<div style="font-weight:900;color:#0B1F3A;">Tawhid OS 2027</div></div>' +
    '<div class="kpis">' +
    '<div class="kpi"><b>' + rows.length + '</b><span>إجمالي الطلاب</span></div>' +
    '<div class="kpi"><b>' + exCols.length + '</b><span>عدد الاختبارات</span></div>' +
    '<div class="kpi"><b>' + classAvg + '%</b><span>المتوسط العام</span></div>' +
    '<div class="kpi"><b>' + Math.round((passCount / rows.length) * 100) + '%</b><span>نسبة النجاح (' + passCount + '/' + rows.length + ')</span></div>' +
    '</div>' +
    '<table><thead><tr><th>#</th><th>اسم الطالب</th><th>المستوى</th>' + examTh + '<th>المشاركة</th><th>المعدل</th><th>التقدير</th></tr></thead><tbody>' +
    bodyRows +
    '</tbody></table>' +
    '<footer><span>إشراف المعلم: ' + esc(appState.settings.signature || DEFAULTS.signature) + '</span><span>اعتماد الإدارة: ........................</span></footer>' +
    '</body></html>';

  triggerBlobDownload(
    new Blob([html], { type: 'text/html;charset=utf-8' }),
    'الكشف_التراكمي_الشامل_' + Date.now() + '.html'
  );
  toast('تم تصدير الكشف التراكمي الشامل (افتحه واضغط طباعة لحفظه PDF بدقة لا نهائية).');
}

export async function exportCumulativeGradebookImage(
  rows: CumulativeStudentRow[],
  exams: ExamRecord[],
  results: StudentResult[],
  quality: '2k' | '4k' | '8k' = '8k',
  shareMode: 'share' | 'download' = 'share'
): Promise<void> {
  if (!rows.length) {
    toast('لا توجد بيانات طلاب لتصدير الكشف كصورة.');
    return;
  }
  const exCols = getRelevantExamsForDirectory(exams, results).slice(0, 8);
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const maxRows = Math.min(rows.length, 45);
  const shown = rows.slice(0, maxRows);

  // Base logical dimensions; scaled up to 8K/4K cleanly with OOM guard
  const baseW = Math.max(1920, 920 + exCols.length * 165);
  const rowH = 66;
  const headerH = 310;
  const footerH = 110;
  const baseH = headerH + 74 + shown.length * rowH + footerH;

  const hwCap = getDeviceSafeMaxSide();
  const targetLong = Math.min(hwCap, quality === '8k' ? 5760 : quality === '4k' ? 3840 : 2160);
  const idealScale = Math.max(1.5, Math.min(4, targetLong / Math.max(baseW, baseH)));
  const attempts = [idealScale, Math.min(idealScale, 2.5), Math.min(idealScale, 1.8), 1.2];

  const today = new Date().toLocaleDateString('ar-SY', { year: 'numeric', month: 'long', day: 'numeric' });
  const classAvg = Math.round(rows.reduce((s, r) => s + r.avgPct, 0) / rows.length);
  const passCount = rows.filter((r) => r.avgPct >= passMark).length;

  let finalDataUrl = '';
  let finalW = 0;
  let finalH = 0;

  for (const sc of attempts) {
    try {
      const W = Math.round(baseW * sc);
      const H = Math.round(baseH * sc);
      // Browser safe upper limit check (~50M pixels)
      if (W * H > 52_000_000) continue;
      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      const ctx = cv.getContext('2d');
      if (!ctx) continue;
      ctx.scale(sc, sc);

      // Background
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, baseW, baseH);

      // Navy Header Band
      const hGrad = ctx.createLinearGradient(0, 0, baseW, 210);
      hGrad.addColorStop(0, '#071429');
      hGrad.addColorStop(1, '#122E58');
      ctx.fillStyle = hGrad;
      ctx.fillRect(0, 0, baseW, 210);

      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#F5C451';
      ctx.font = '800 28px Cairo, sans-serif';
      ctx.fillText(appState.settings.schoolName || DEFAULTS.schoolName, baseW - 56, 66);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 44px Cairo, sans-serif';
      ctx.fillText('كشف العلامات التراكمي الشامل (جميع الاختبارات)', baseW - 56, 130);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '700 22px Cairo, sans-serif';
      ctx.fillText('التاريخ: ' + today + '  •  عدد الطلاب: ' + rows.length + '  •  الاختبارات: ' + exCols.length, baseW - 56, 176);

      // KPI Strip
      const kpis = [
        { l: 'إجمالي الطلاب', v: String(rows.length), c: '#0F172A' },
        { l: 'المتوسط العام', v: classAvg + '%', c: '#2563EB' },
        { l: 'نسبة النجاح', v: Math.round((passCount / rows.length) * 100) + '%', c: '#059669' },
        { l: 'درجة النجاح', v: passMark + '%', c: '#B45309' }
      ];
      const kw = (baseW - 112 - 36) / 4;
      kpis.forEach((k, i) => {
        const x = baseW - 56 - kw - i * (kw + 12);
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, x, 224, kw, 70, 14);
        ctx.fill();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = k.c;
        ctx.font = '900 30px Cairo, sans-serif';
        ctx.fillText(k.v, x + kw / 2, 260);
        ctx.fillStyle = '#64748B';
        ctx.font = '700 16px Cairo, sans-serif';
        ctx.fillText(k.l, x + kw / 2, 284);
      });

      // Table Columns (RTL: from right to left)
      const padX = 48;
      const tblW = baseW - padX * 2;
      const colNumW = 64;
      const colNameW = 360;
      const colAvgW = 140;
      const colGradeW = 175;
      const colCountW = 110;
      const fixedSum = colNumW + colNameW + colAvgW + colGradeW + colCountW;
      const examColW = exCols.length ? Math.floor((tblW - fixedSum) / exCols.length) : 0;

      // Table Header Row
      const tblTop = headerH;
      ctx.fillStyle = '#0B1F3A';
      roundRect(ctx, padX, tblTop, tblW, 66, 12);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 20px Cairo, sans-serif';
      let cx = baseW - padX;
      const drawCellCenter = (txt: string, w: number, y: number) => {
        ctx.textAlign = 'center';
        ctx.fillText(txt, cx - w / 2, y);
        cx -= w;
      };
      drawCellCenter('#', colNumW, tblTop + 40);
      drawCellCenter('اسم الطالب', colNameW, tblTop + 40);
      exCols.forEach((e) => drawCellCenter(e.title.slice(0, 14), examColW, tblTop + 40));
      drawCellCenter('الاختبارات', colCountW, tblTop + 40);
      drawCellCenter('المعدل', colAvgW, tblTop + 40);
      drawCellCenter('التقدير', colGradeW, tblTop + 40);

      // Table Rows
      shown.forEach((r, ri) => {
        const ry = tblTop + 72 + ri * rowH;
        ctx.fillStyle = ri % 2 === 0 ? '#FFFFFF' : '#F1F5F9';
        ctx.fillRect(padX, ry, tblW, rowH - 2);
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1;
        ctx.strokeRect(padX, ry, tblW, rowH - 2);

        cx = baseW - padX;
        const midY = ry + 41;

        ctx.fillStyle = '#475569';
        ctx.font = '800 20px Cairo, sans-serif';
        drawCellCenter(String(ri + 1), colNumW, midY);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#0F172A';
        ctx.font = '900 22px Cairo, sans-serif';
        ctx.fillText(r.displayName.slice(0, 26), cx - 14, midY);
        cx -= colNameW;

        exCols.forEach((e) => {
          const rec = r.byExam[e.examId];
          ctx.textAlign = 'center';
          if (!rec) {
            ctx.fillStyle = '#94A3B8';
            ctx.font = '700 20px Cairo, sans-serif';
            ctx.fillText('—', cx - examColW / 2, midY);
          } else {
            ctx.fillStyle = rec.percentage >= 85 ? '#059669' : rec.percentage >= passMark ? '#2563EB' : '#DC2626';
            ctx.font = '900 21px Cairo, sans-serif';
            ctx.fillText(rec.percentage + '%', cx - examColW / 2, ry + 32);
            ctx.fillStyle = '#64748B';
            ctx.font = '700 15px Cairo, sans-serif';
            ctx.fillText(rec.score + '/' + rec.totalPoints, cx - examColW / 2, ry + 54);
          }
          cx -= examColW;
        });

        ctx.fillStyle = '#334155';
        ctx.font = '800 20px Cairo, sans-serif';
        drawCellCenter(r.examCount + ' / ' + exCols.length, colCountW, midY);

        ctx.fillStyle = r.avgPct >= 85 ? '#059669' : r.avgPct >= passMark ? '#2563EB' : '#DC2626';
        ctx.font = '900 24px Cairo, sans-serif';
        drawCellCenter(r.avgPct + '%', colAvgW, midY);

        ctx.fillStyle = '#0F172A';
        ctx.font = '800 19px Cairo, sans-serif';
        drawCellCenter(resolveGradeLabel(r.avgPct).slice(0, 14), colGradeW, midY);
      });

      // Footer
      const fy = baseH - 74;
      ctx.fillStyle = '#0B1F3A';
      roundRect(ctx, padX, fy, tblW, 56, 12);
      ctx.fill();
      ctx.textAlign = 'right';
      ctx.fillStyle = '#F5C451';
      ctx.font = '800 22px Cairo, sans-serif';
      ctx.fillText('إشراف المعلم: ' + (appState.settings.signature || DEFAULTS.signature), baseW - padX - 24, fy + 36);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '700 18px Cairo, sans-serif';
      ctx.fillText(W + '×' + H + ' PNG • ' + (rows.length > maxRows ? ('أول ' + maxRows + ' طالب') : 'الكشف الكامل'), padX + 24, fy + 36);

      const url = cv.toDataURL('image/png');
      cv.width = 0; cv.height = 0;
      if (url && url.length > 5000) {
        finalDataUrl = url;
        finalW = W;
        finalH = H;
        break;
      }
    } catch (_) {
      continue;
    }
  }

  if (!finalDataUrl) {
    toast('تعذّر تصدير الكشف كصورة — جرّب تصديره بصيغة PDF بدقة لا نهائية.');
    return;
  }

  const fname = 'كشف_العلامات_الشامل_' + finalW + 'x' + finalH + '.png';
  if (shareMode === 'download') {
    const bin = atob((finalDataUrl.split(',')[1] || ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    triggerBlobDownload(new Blob([bytes], { type: 'image/png' }), fname);
    toast('تم حفظ الكشف الشامل كصورة فائقة الدقة (' + finalW + '×' + finalH + ')!');
  } else {
    await shareBase64File(
      fname,
      (finalDataUrl.split(',')[1] || ''),
      'image/png',
      'كشف العلامات التراكمي الشامل',
      'كشف العلامات التراكمي — ' + (appState.settings.schoolName || DEFAULTS.schoolName) + ' (' + finalW + '×' + finalH + ')'
    );
  }
}


export async function exportStudentTranscriptImage(
  studentName: string,
  results: StudentResult[],
  quality: '2k' | '4k' | '8k' = '8k',
  shareMode: 'share' | 'download' = 'share'
): Promise<void> {
  const norm = normAr(studentName);
  const hist = results.filter((r) => normAr(r.studentName) === norm).slice(0, 10);
  if (!hist.length) {
    toast('لا توجد اختبارات مسجلة لهذا الطالب.');
    return;
  }
  const pcts = hist.map((h) => Number(h.percentage) || 0);
  const avg = Math.round(pcts.reduce((s, v) => s + v, 0) / hist.length);
  const best = Math.max(...pcts);
  const low = Math.min(...pcts);
  const totalPts = hist.reduce((s, h) => s + (Number(h.score) || 0), 0);
  const totalMax = hist.reduce((s, h) => s + (Number(h.totalPoints) || 0), 0);
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const metas = getActiveLevelMeta();
  const lvId = (appState.levelOverrides[norm] || hist[0]?.levelId || 'L2') as LevelId;
  const lvLabel = metas.find((m) => m.id === lvId)?.label || lvId;

  const baseW = 1200;
  const rowH = 92;
  const baseH = 540 + hist.length * rowH + 120;
  const hwCap = getDeviceSafeMaxSide();
  const targetLong = Math.min(hwCap, quality === '8k' ? 5760 : quality === '4k' ? 3840 : 2160);
  const idealScale = Math.max(1.8, Math.min(4.5, targetLong / Math.max(baseW, baseH)));
  const attempts = [idealScale, Math.min(idealScale, 3), Math.min(idealScale, 2), 1.5];

  let finalDataUrl = '';
  let finalW = 0;
  let finalH = 0;

  for (const sc of attempts) {
    try {
      const W = Math.round(baseW * sc);
      const H = Math.round(baseH * sc);
      if (W * H > 56_000_000) continue;
      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      const ctx = cv.getContext('2d');
      if (!ctx) continue;
      ctx.scale(sc, sc);

      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, baseW, baseH);

      const hGrad = ctx.createLinearGradient(0, 0, baseW, 250);
      hGrad.addColorStop(0, '#071429');
      hGrad.addColorStop(1, '#143361');
      ctx.fillStyle = hGrad;
      ctx.fillRect(0, 0, baseW, 250);

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F5C451';
      ctx.font = '800 28px Cairo, sans-serif';
      ctx.fillText(appState.settings.schoolName || DEFAULTS.schoolName, baseW / 2, 62);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 44px Cairo, sans-serif';
      ctx.fillText('بطاقة محصّلة الطالب الشاملة (جميع الاختبارات)', baseW / 2, 126);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '700 24px Cairo, sans-serif';
      ctx.fillText('المستوى: ' + lvLabel + '  •  التاريخ: ' + new Date().toLocaleDateString('ar-SY'), baseW / 2, 178);

      // Student Identity & Average Plaque
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, 52, 210, baseW - 104, 198, 24);
      ctx.fill();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.fillStyle = '#64748B';
      ctx.font = '700 22px Cairo, sans-serif';
      ctx.fillText('الطالب:', baseW - 88, 258);
      ctx.fillStyle = '#0F172A';
      ctx.font = '900 40px Cairo, sans-serif';
      ctx.fillText(studentName.slice(0, 34), baseW - 88, 314);
      ctx.fillStyle = '#475569';
      ctx.font = '800 22px Cairo, sans-serif';
      ctx.fillText('عدد الاختبارات: ' + hist.length + '  •  المجموع: ' + totalPts + '/' + totalMax + '  •  الأعلى: ' + best + '%  •  الأدنى: ' + low + '%', baseW - 88, 368);

      const badgeCol = avg >= 85 ? '#059669' : avg >= passMark ? '#2563EB' : '#DC2626';
      ctx.fillStyle = badgeCol;
      roundRect(ctx, 84, 240, 224, 138, 20);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 52px Cairo, sans-serif';
      ctx.fillText(avg + '%', 196, 306);
      ctx.font = '800 22px Cairo, sans-serif';
      ctx.fillText(resolveGradeLabel(avg), 196, 352);

      // Section Heading
      ctx.textAlign = 'right';
      ctx.fillStyle = '#0B1F3A';
      ctx.font = '900 30px Cairo, sans-serif';
      ctx.fillText('سجل الأداء التفصيلي عبر الاختبارات:', baseW - 58, 466);

      // Exam Rows with visual progress bars
      hist.forEach((h, i) => {
        const y = 492 + i * rowH;
        const p = Number(h.percentage) || 0;
        const barCol = p >= 85 ? '#10B981' : p >= passMark ? '#3B82F6' : '#EF4444';

        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, 52, y, baseW - 104, rowH - 12, 16);
        ctx.fill();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.textAlign = 'right';
        ctx.fillStyle = '#0F172A';
        ctx.font = '800 23px Cairo, sans-serif';
        ctx.fillText((i + 1) + '. ' + String(h.examTitle || '').slice(0, 44), baseW - 76, y + 36);

        ctx.textAlign = 'left';
        ctx.fillStyle = barCol;
        ctx.font = '900 26px Cairo, sans-serif';
        ctx.fillText(p + '%  (' + h.score + '/' + h.totalPoints + ')', 78, y + 38);

        // Progress Bar track
        const trackX = 78;
        const trackW = baseW - 156;
        ctx.fillStyle = '#E2E8F0';
        roundRect(ctx, trackX, y + 54, trackW, 13, 7);
        ctx.fill();
        ctx.fillStyle = barCol;
        const fillW = Math.max(16, Math.round((Math.min(100, p) / 100) * trackW));
        roundRect(ctx, trackX + (trackW - fillW), y + 54, fillW, 13, 7);
        ctx.fill();
      });

      // Footer
      const fy = baseH - 86;
      ctx.fillStyle = '#0B1F3A';
      roundRect(ctx, 52, fy, baseW - 104, 62, 16);
      ctx.fill();
      ctx.textAlign = 'right';
      ctx.fillStyle = '#F5C451';
      ctx.font = '800 24px Cairo, sans-serif';
      ctx.fillText('إشراف المعلم: ' + (appState.settings.signature || DEFAULTS.signature), baseW - 82, fy + 40);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '700 18px Cairo, sans-serif';
      ctx.fillText(W + '×' + H + ' PNG', 82, fy + 40);

      const url = cv.toDataURL('image/png');
      cv.width = 0; cv.height = 0;
      if (url && url.length > 5000) {
        finalDataUrl = url;
        finalW = W;
        finalH = H;
        break;
      }
    } catch (_) {
      continue;
    }
  }

  if (!finalDataUrl) {
    toast('تعذّر تصدير بطاقة محصّلة الطالب.');
    return;
  }

  const fname = 'محصلة_' + studentName.slice(0, 18).replace(/\s+/g, '_') + '_' + finalW + 'x' + finalH + '.png';
  if (shareMode === 'download') {
    const bin = atob((finalDataUrl.split(',')[1] || ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    triggerBlobDownload(new Blob([bytes], { type: 'image/png' }), fname);
    toast('تم حفظ بطاقة محصّلة الطالب بدقة ' + finalW + '×' + finalH + ' ✓');
  } else {
    await shareBase64File(
      fname,
      (finalDataUrl.split(',')[1] || ''),
      'image/png',
      'بطاقة محصّلة الطالب: ' + studentName,
      'محصّلة الطالب ' + studentName + ' عبر جميع الاختبارات (' + avg + '%)'
    );
  }
}

export interface LevelMoveSuggestion {
  studentName: string;
  norm: string;
  currentLevel: LevelId;
  suggestedLevel: LevelId;
  direction: 'promote' | 'support';
  recentAvg: number;
  recentCount: number;
  reason: string;
}

export interface LevelComparisonRow {
  levelId: LevelId;
  label: string;
  submissions: number;
  uniqueStudents: number;
  avgPct: number;
  passRate: number;
  avgTimeSec: number;
}

export function buildLevelPromotionSuggestions(rows: CumulativeStudentRow[]): LevelMoveSuggestion[] {
  const out: LevelMoveSuggestion[] = [];
  rows.forEach((row) => {
    const subs = (row.submissions || []).slice(0, 3);
    if (subs.length < 2) return;
    const recentAvg = Math.round(subs.reduce((s, x) => s + (Number(x.percentage) || 0), 0) / subs.length);
    if (recentAvg >= 90 && row.levelId === 'L1') {
      out.push({
        studentName: row.displayName, norm: row.norm, currentLevel: 'L1', suggestedLevel: 'L2',
        direction: 'promote', recentAvg, recentCount: subs.length,
        reason: 'متفوّق بثبات (' + recentAvg + '% في آخر ' + subs.length + ' اختبارات) — جاهز للترقية إلى المستوى المتوسط.'
      });
    } else if (recentAvg >= 90 && row.levelId === 'L2') {
      out.push({
        studentName: row.displayName, norm: row.norm, currentLevel: 'L2', suggestedLevel: 'L3',
        direction: 'promote', recentAvg, recentCount: subs.length,
        reason: 'متفوّق بثبات (' + recentAvg + '% في آخر ' + subs.length + ' اختبارات) — جاهز للترقية إلى المستوى المتقدم.'
      });
    } else if (recentAvg < 55 && row.levelId === 'L3') {
      out.push({
        studentName: row.displayName, norm: row.norm, currentLevel: 'L3', suggestedLevel: 'L2',
        direction: 'support', recentAvg, recentCount: subs.length,
        reason: 'تعثر متكرر (' + recentAvg + '% في آخر ' + subs.length + ' اختبارات) — يُنصح بدعمه في المستوى المتوسط مؤقتاً.'
      });
    } else if (recentAvg < 55 && row.levelId === 'L2') {
      out.push({
        studentName: row.displayName, norm: row.norm, currentLevel: 'L2', suggestedLevel: 'L1',
        direction: 'support', recentAvg, recentCount: subs.length,
        reason: 'يحتاج تأسيساً إضافياً (' + recentAvg + '% في آخر ' + subs.length + ' اختبارات) — يُنصح بدعمه في مستوى التأسيس.'
      });
    }
  });
  out.sort((a, b) => (a.direction === 'promote' ? -1 : 1) - (b.direction === 'promote' ? -1 : 1) || b.recentAvg - a.recentAvg);
  return out;
}

export function computeLevelComparisonStats(results: StudentResult[]): LevelComparisonRow[] {
  const metas = getActiveLevelMeta();
  const passMark = Number(appState.settings.defaultPassMark || 60);
  return (['L1', 'L2', 'L3'] as LevelId[]).map((lvId) => {
    const sub = results.filter((r) => (appState.levelOverrides[normAr(r.studentName)] || r.levelId || 'L2') === lvId);
    const uniq = new Set(sub.map((r) => normAr(r.studentName))).size;
    const avgPct = sub.length ? Math.round(sub.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / sub.length) : 0;
    const passRate = sub.length ? Math.round((sub.filter((r) => (Number(r.percentage) || 0) >= passMark).length / sub.length) * 100) : 0;
    const avgTimeSec = sub.length ? Math.round(sub.reduce((s, r) => s + (Number(r.timeSpentSec) || 0), 0) / sub.length) : 0;
    const label = metas.find((m) => m.id === lvId)?.label || lvId;
    return { levelId: lvId, label, submissions: sub.length, uniqueStudents: uniq, avgPct, passRate, avgTimeSec };
  });
}
