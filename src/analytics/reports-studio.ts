import { appState, $, esc, getActiveLevelMeta, normAr, resolveGradeLabel } from '../core/state';
import { makeBtn } from '../core/architecture';
import { computeStudentTrend, loadWorkspacePrefs, saveWorkspacePrefs } from '../core/forty-master-ux';
import {
  haptic,
  setBusy,
  shareBase64File,
  shareMultipleBase64Files,
  toast,
  triggerBlobDownload,
  type BatchShareFileItem
} from '../core/native-bridge';
import { buildZipUint8, csvSafeCell, dataUrlToUint8 } from '../core/crypto-qr';
import { ensureFontsLoaded, roundRect } from '../studio/renderer';
import { formatDualDate } from '../awards/certificate-engine';
import { buildCumulativeDirectory, computeLevelComparisonStats } from './student-directory';
import { computePsychometrics } from './psychometrics';
import type { LevelId, StudentResult } from '../core/types';

export type ReportStudioTab = 'student' | 'batch' | 'level' | 'exam' | 'all' | 'compare';
export type ReportRatioMode = '4:5' | '1:1';
export type ReportQualityScale = 2 | 3;
export interface ReportRenderOpts {
  scale?: ReportQualityScale;
  ratio?: ReportRatioMode;
  privacyMask?: boolean;
  customNote?: string;
}

export interface RenderedReportCard {
  filename: string;
  title: string;
  dataUrl: string;
  b64Data: string;
  W: number;
  H: number;
}

function makeHdCanvas(W = 1080, H = 1350, scale = 2): { cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const cv = document.createElement('canvas');
  cv.width = W * scale;
  cv.height = H * scale;
  const ctx = cv.getContext('2d')!;
  ctx.scale(scale, scale);
  return { cv, ctx };
}

function finalizeCanvasCard(cv: HTMLCanvasElement, filename: string, title: string, W: number, H: number): RenderedReportCard {
  const dataUrl = cv.toDataURL('image/png');
  const b64Data = dataUrl.split(',')[1] || '';
  cv.width = 0;
  cv.height = 0;
  return { filename, title, dataUrl, b64Data, W, H };
}

function drawReportShell(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  badgeText: string,
  headingText: string,
  subText: string,
  accentA: string,
  accentB: string
): void {
  // Rich deep navy executive backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#071124');
  bg.addColorStop(0.55, '#0C1B38');
  bg.addColorStop(1, '#050B17');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative glow arcs (zero visual noise)
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = accentA;
  ctx.beginPath();
  ctx.arc(W - 110, 120, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = accentB;
  ctx.beginPath();
  ctx.arc(120, H - 140, 200, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Outer executive frame
  ctx.fillStyle = '#0B162C';
  ctx.strokeStyle = accentA;
  ctx.lineWidth = 3;
  roundRect(ctx, 34, 34, W - 68, H - 68, 32);
  ctx.fill();
  ctx.stroke();

  // Top Header Strip
  const hdrGrad = ctx.createLinearGradient(54, 54, W - 54, 210);
  hdrGrad.addColorStop(0, accentA);
  hdrGrad.addColorStop(1, accentB);
  ctx.fillStyle = hdrGrad;
  roundRect(ctx, 54, 54, W - 108, 166, 24);
  ctx.fill();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // School & Badge pill
  ctx.fillStyle = 'rgba(6, 11, 22, 0.34)';
  roundRect(ctx, W / 2 - 230, 70, 460, 36, 18);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 18px Cairo, sans-serif';
  ctx.fillText((appState.settings.schoolName || 'مدرسة التوحيد') + '  •  ' + badgeText, W / 2, 88, 430);

  // Main Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 34px Amiri, Cairo, serif';
  ctx.fillText(headingText.slice(0, 42), W / 2, 144, W - 150);

  // Subtitle
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '700 20px Cairo, sans-serif';
  ctx.fillText(subText.slice(0, 62), W / 2, 190, W - 150);

  // Footer
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(64, H - 104);
  ctx.lineTo(W - 64, H - 104);
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 18px Cairo, sans-serif';
  ctx.fillText(formatDualDate(), W - 68, H - 68);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#F5C451';
  ctx.font = '700 24px Amiri, Cairo, serif';
  ctx.fillText(appState.settings.signature || 'المعلم المشرف', 68, H - 68);
}

function drawKpiRow(
  ctx: CanvasRenderingContext2D,
  y: number,
  W: number,
  kpis: Array<{ label: string; value: string; color: string }>
): void {
  const padX = 56;
  const gap = 16;
  const n = kpis.length;
  const boxW = Math.floor((W - padX * 2 - gap * (n - 1)) / n);
  const boxH = 108;

  kpis.forEach((k, idx) => {
    const x = W - padX - boxW - idx * (boxW + gap);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, boxW, boxH, 20);
    ctx.fill();
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = k.color;
    ctx.font = '900 34px Cairo, sans-serif';
    ctx.fillText(k.value, x + boxW / 2, y + 42, boxW - 16);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 17px Cairo, sans-serif';
    ctx.fillText(k.label, x + boxW / 2, y + 82, boxW - 16);
  });
}

function drawTierBars(
  ctx: CanvasRenderingContext2D,
  y: number,
  W: number,
  list: StudentResult[]
): void {
  const padX = 56;
  const boxW = W - padX * 2;
  const boxH = 178;
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, padX, y, boxW, boxH, 22);
  ctx.fill();
  ctx.stroke();

  const total = Math.max(1, list.length);
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const tiers = [
    { lbl: 'ممتاز (85%+)', cnt: list.filter((r) => (Number(r.percentage) || 0) >= 85).length, col: '#10B981' },
    { lbl: 'جيد جداً (75-84%)', cnt: list.filter((r) => { const p = Number(r.percentage) || 0; return p >= 75 && p < 85; }).length, col: '#38BDF8' },
    { lbl: 'جيد (' + passMark + '-74%)', cnt: list.filter((r) => { const p = Number(r.percentage) || 0; return p >= passMark && p < 75; }).length, col: '#F5C451' },
    { lbl: 'متابعة (<' + passMark + '%)', cnt: list.filter((r) => (Number(r.percentage) || 0) < passMark).length, col: '#F43F5E' }
  ];

  ctx.direction = 'rtl';
  ctx.textBaseline = 'middle';
  tiers.forEach((t, i) => {
    const ry = y + 28 + i * 38;
    const pct = Math.round((t.cnt / total) * 100);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '800 17px Cairo, sans-serif';
    ctx.fillText(t.lbl, W - padX - 20, ry);

    const barX = padX + 110;
    const barW = boxW - 310;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, barX, ry - 9, barW, 18, 9);
    ctx.fill();
    if (pct > 0) {
      ctx.fillStyle = t.col;
      roundRect(ctx, barX + barW - Math.max(16, Math.round((barW * pct) / 100)), ry - 9, Math.max(16, Math.round((barW * pct) / 100)), 18, 9);
      ctx.fill();
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = t.col;
    ctx.font = '900 17px Cairo, sans-serif';
    ctx.fillText(t.cnt + ' (' + pct + '%)', padX + 20, ry);
  });
}

function cleanFileSlug(raw: string): string {
  return String(raw || 'report').trim().replace(/\s+/g, '_').replace(/[\\/:*?"<>|]+/g, '').slice(0, 28) || 'report';
}

/**
 * 1. INDIVIDUAL STUDENT PROGRESS HD CARD (Exams 1, 2, 3, 4... Progression Chart + KPIs + Trend + Attendance)
 */
export async function renderStudentProgressReportCard(studentName: string, serialNo?: number, opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale || 2);
  const norm = normAr(studentName);
  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');
  const rankIdx = allDir.findIndex((x) => x.norm === norm);
  const dirEntry = rankIdx >= 0 ? allDir[rankIdx] : null;
  const histDesc = (appState.results || []).filter((r) => normAr(r.studentName) === norm);
  const histChrono = histDesc.slice().reverse(); // oldest -> newest (Exam 1, 2, 3, 4...)
  const pcts = histChrono.map((r) => Math.max(0, Math.min(100, Math.round(Number(r.percentage) || 0))));
  const avg = pcts.length ? Math.round(pcts.reduce((s, v) => s + v, 0) / pcts.length) : 0;
  const best = pcts.length ? Math.max(...pcts) : 0;
  const trend = computeStudentTrend(studentName, appState.results);

  let presDays = 0, meritPts = 0;
  (appState.attendance || []).forEach((rec) => {
    if (rec.present?.some((x) => normAr(x) === norm)) presDays++;
    Object.entries(rec.merits || {}).forEach(([k, v]) => { if (normAr(k) === norm) meritPts += Number(v) || 0; });
  });

  const lvMeta = getActiveLevelMeta().find((m) => m.id === (dirEntry?.levelId || 'L2'));
  const badgePrefix = serialNo ? ('تقرير طالب #' + serialNo) : 'بطاقة تطور مستوى الطالب';
  drawReportShell(
    ctx,
    W,
    H,
    badgePrefix,
    opts.privacyMask ? ('طالب #' + (serialNo || (rankIdx >= 0 ? rankIdx + 1 : 1))) : studentName,
    (lvMeta ? lvMeta.label : 'طالب مدرسة التوحيد') + '  •  ' + resolveGradeLabel(avg) + '  •  الاتجاه: ' + trend.symbol + ' ' + trend.label,
    '#0284C7',
    '#1D4ED8'
  );

  drawKpiRow(ctx, 242, W, [
    { label: 'المعدل التراكمي', value: avg + '%', color: avg >= 85 ? '#34D399' : (avg >= 60 ? '#F5C451' : '#FB7185') },
    { label: 'الترتيب العام', value: rankIdx >= 0 ? ('#' + (rankIdx + 1)) : '—', color: '#FDE68A' },
    { label: 'عدد الاختبارات', value: String(histChrono.length), color: '#38BDF8' },
    { label: 'أعلى درجة / النجوم', value: best + '% • ' + meritPts + '⭐', color: '#C084FC' }
  ]);

  // Multi-Exam Progression Curve Box (Exams 1, 2, 3, 4...)
  const chX = 56, chY = 374, chW = W - 112, chH = 340;
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.strokeStyle = 'rgba(56,189,248,0.28)';
  ctx.lineWidth = 2;
  roundRect(ctx, chX, chY, chW, chH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '900 22px Cairo, sans-serif';
  ctx.fillText('📈 منحنى تطور الأداء عبر الاختبارات (من الأقدم إلى الأحدث)', chX + chW - 26, chY + 34);

  const plotPts = histChrono.slice(-8);
  const gx1 = chX + 68, gx2 = chX + chW - 68, gy1 = chY + 76, gy2 = chY + chH - 58;

  // Grid lines (100%, 75%, 50%, 25%)
  [100, 75, 50, 25].forEach((val) => {
    const yy = gy2 - ((val / 100) * (gy2 - gy1));
    ctx.strokeStyle = 'rgba(148,163,184,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(gx1 - 12, yy);
    ctx.lineTo(gx2 + 12, yy);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748B';
    ctx.font = '700 13px Cairo, sans-serif';
    ctx.fillText(val + '%', gx1 - 18, yy + 4);
  });

  if (plotPts.length > 0) {
    const coords = plotPts.map((item, i) => {
      const x = plotPts.length === 1 ? (gx1 + gx2) / 2 : gx1 + (i * (gx2 - gx1)) / (plotPts.length - 1);
      const pct = Math.max(0, Math.min(100, Number(item.percentage) || 0));
      const y = gy2 - (pct / 100) * (gy2 - gy1);
      return { x, y, pct, label: 'ت ' + (i + 1) };
    });

    // Shaded area under curve
    if (coords.length >= 2) {
      const areaGrad = ctx.createLinearGradient(0, gy1, 0, gy2);
      areaGrad.addColorStop(0, 'rgba(56,189,248,0.34)');
      areaGrad.addColorStop(1, 'rgba(56,189,248,0.02)');
      ctx.fillStyle = areaGrad;
      ctx.beginPath();
      ctx.moveTo(coords[0].x, gy2);
      coords.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(coords[coords.length - 1].x, gy2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      coords.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
    }

    coords.forEach((p) => {
      ctx.fillStyle = p.pct >= 85 ? '#34D399' : (p.pct >= 60 ? '#F5C451' : '#FB7185');
      ctx.strokeStyle = '#071124';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 18px Cairo, sans-serif';
      ctx.fillText(p.pct + '%', p.x, p.y - 22);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '700 15px Cairo, sans-serif';
      ctx.fillText(p.label, p.x, gy2 + 24);
    });
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 20px Cairo, sans-serif';
    ctx.fillText('لا توجد اختبارات مسجّلة لهذا الطالب بعد.', W / 2, (gy1 + gy2) / 2);
  }

  // Recent Exams Breakdown Table (up to 6 latest exams)
  const tblY = 738;
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, tblY, W - 112, 366, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FDE68A';
  ctx.font = '900 21px Cairo, sans-serif';
  ctx.fillText('📋 سجل آخر الاختبارات التفصيلي', W - 82, tblY + 34);

  const recent6 = histDesc.slice(0, 6);
  recent6.forEach((r, idx) => {
    const ry = tblY + 76 + idx * 46;
    ctx.fillStyle = idx % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'transparent';
    roundRect(ctx, 72, ry - 18, W - 144, 38, 10);
    ctx.fill();

    const pct = Math.round(Number(r.percentage) || 0);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 18px Cairo, sans-serif';
    ctx.fillText((idx + 1) + '. ' + String(r.examTitle || 'اختبار').slice(0, 34), W - 88, ry);

    ctx.textAlign = 'left';
    ctx.fillStyle = pct >= 85 ? '#34D399' : (pct >= 60 ? '#F5C451' : '#FB7185');
    ctx.font = '900 19px Cairo, sans-serif';
    ctx.fillText(pct + '%  (' + r.score + '/' + r.totalPoints + ')', 88, ry);
  });

  // Educational Summary & Attendance Banner
  const sumY = 1124;
  ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, sumY, W - 112, 96, 20);
  ctx.fill();
  ctx.stroke();

  const advice =
    avg >= 90 ? 'أداء متفوّق وثابت؛ نوصي بالمحافظة على هذا الإتقان والتميّز.'
    : avg >= 75 ? 'أداء جيد جداً ومبشّر؛ مراجعة الأخطاء القليلة ترفع المعدل للامتياز.'
    : avg >= 60 ? 'مستوى مقبول قابل للقفز السريع مع مراجعة منتظمة قبل كل اختبار.'
    : 'يحتاج الطالب متابعةً فرديةً ومراجعةً هادئة لأساسيات الدروس السابقة.';

  ctx.textAlign = 'right';
  ctx.fillStyle = '#A7F3D0';
  ctx.font = '800 18px Cairo, sans-serif';
  ctx.fillText('التوصية التربوية • الحضور: ' + presDays + ' يوم • نجوم التميّز: ' + meritPts + ' ⭐', W - 82, sumY + 32);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 18px Cairo, sans-serif';
  ctx.fillText((opts.customNote && opts.customNote.trim()) ? opts.customNote.trim().slice(0, 88) : advice, W - 82, sumY + 66, W - 164);

  const prefix = serialNo ? (String(serialNo).padStart(2, '0') + '_') : '';
  return finalizeCanvasCard(cv, prefix + 'تطور_' + cleanFileSlug(studentName) + '.png', 'تقرير تطور الطالب: ' + studentName, W, H);
}

/**
 * 2. STANDALONE PER-LEVEL REPORT CARD (L1 alone / L2 alone / L3 alone)
 */
export async function renderLevelStandaloneReportCard(levelId: LevelId): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = 1350;
  const { cv, ctx } = makeHdCanvas(W, H, 2);
  const meta = getActiveLevelMeta().find((m) => m.id === levelId) || { id: levelId, label: levelId, ageRange: '' };
  const dir = buildCumulativeDirectory(appState.results, 'avg', '').filter((s) => s.levelId === levelId);
  const normSet = new Set(dir.map((s) => s.norm));
  const levelResults = appState.results.filter((r) => normSet.has(normAr(r.studentName)) || r.levelId === levelId);
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const avg = dir.length ? Math.round(dir.reduce((s, x) => s + x.avgPct, 0) / dir.length) : 0;
  const passRate = dir.length ? Math.round((dir.filter((x) => x.avgPct >= passMark).length / dir.length) * 100) : 0;
  const top85 = dir.filter((x) => x.avgPct >= 85).length;

  const pal = levelId === 'L1' ? ['#059669', '#0F766E'] : (levelId === 'L2' ? ['#0284C7', '#1D4ED8'] : ['#B45309', '#92400E']);
  drawReportShell(
    ctx,
    W,
    H,
    'تقرير مستوى مستقل (' + levelId + ')',
    meta.label,
    (meta.ageRange ? (meta.ageRange + '  •  ') : '') + dir.length + ' طالب  •  ' + levelResults.length + ' ورقة اختبار',
    pal[0],
    pal[1]
  );

  drawKpiRow(ctx, 242, W, [
    { label: 'عدد الطلاب', value: String(dir.length), color: '#38BDF8' },
    { label: 'متوسط المستوى', value: avg + '%', color: '#F5C451' },
    { label: 'نسبة النجاح', value: passRate + '%', color: '#34D399' },
    { label: 'المتفوّقون 85%+', value: String(top85), color: '#C084FC' }
  ]);

  drawTierBars(ctx, 372, W, levelResults);

  // Top Ranked Students Table inside this Level (up to 10)
  const listY = 574;
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, listY, W - 112, 640, 24);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FDE68A';
  ctx.font = '900 22px Cairo, sans-serif';
  ctx.fillText('🏆 ترتيب طلاب ' + meta.label + ' (أعلى 10 طلاب)', W - 82, listY + 36);

  const medals = ['🥇', '🥈', '🥉'];
  const shown = dir.slice(0, 10);
  if (!shown.length) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 22px Cairo, sans-serif';
    ctx.fillText('لا توجد نتائج مسجّلة لهذا المستوى بعد.', W / 2, listY + 310);
  } else {
    shown.forEach((s, idx) => {
      const ry = listY + 86 + idx * 54;
      ctx.fillStyle = idx < 3 ? 'rgba(245,196,81,0.10)' : (idx % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'transparent');
      roundRect(ctx, 72, ry - 20, W - 144, 44, 12);
      ctx.fill();

      const tr = computeStudentTrend(s.displayName, appState.results);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = (idx < 3 ? '900' : '700') + ' 19px Cairo, sans-serif';
      const rk = idx < 3 ? medals[idx] : ((idx + 1) + '.');
      ctx.fillText(rk + '  ' + s.displayName.slice(0, 32), W - 88, ry);

      ctx.textAlign = 'left';
      ctx.fillStyle = s.avgPct >= 85 ? '#34D399' : (s.avgPct >= passMark ? '#F5C451' : '#FB7185');
      ctx.font = '900 20px Cairo, sans-serif';
      const trTxt = tr.direction === 'single' ? '' : ('  ' + tr.symbol);
      ctx.fillText(s.avgPct + '% (' + s.examCount + ' اختبارات)' + trTxt, 88, ry);
    });
  }

  return finalizeCanvasCard(cv, 'تقرير_مستوى_' + levelId + '.png', 'تقرير ' + meta.label, W, H);
}

/**
 * 3. LEVELS COMPARISON EXECUTIVE HD CARD (L1 vs L2 vs L3)
 */
export async function renderLevelsComparisonReportCard(): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = 1350;
  const { cv, ctx } = makeHdCanvas(W, H, 2);
  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');
  const stats = computeLevelComparisonStats(appState.results);
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const topByLevel: Record<LevelId, number> = { L1: 0, L2: 0, L3: 0 };
  allDir.forEach((s) => {
    if (s.avgPct >= 85) topByLevel[s.levelId] = (topByLevel[s.levelId] || 0) + 1;
  });
  const totalStu = stats.reduce((s, x) => s + x.uniqueStudents, 0);
  const bestLv = stats.slice().sort((a, b) => b.avgPct - a.avgPct)[0];

  drawReportShell(
    ctx,
    W,
    H,
    'مقارنة المستويات الثلاثة',
    'التقرير المقارن الشامل بين المستويات',
    'إجمالي الطلاب: ' + totalStu + '  •  الأعلى أداءً: ' + (bestLv && bestLv.uniqueStudents > 0 ? (bestLv.label + ' (' + bestLv.avgPct + '%)') : '—'),
    '#7C3AED',
    '#2563EB'
  );

  const colors = ['#10B981', '#38BDF8', '#F5C451'];
  stats.forEach((st, idx) => {
    const cy = 250 + idx * 250;
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    ctx.strokeStyle = colors[idx % 3];
    ctx.lineWidth = 2;
    roundRect(ctx, 56, cy, W - 112, 224, 24);
    ctx.fill();
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = colors[idx % 3];
    ctx.font = '900 26px Cairo, sans-serif';
    ctx.fillText(st.label + '  (' + st.levelId + ')', W - 82, cy + 40);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 34px Cairo, sans-serif';
    ctx.fillText(st.avgPct + '%', 86, cy + 42);

    // Visual horizontal progress bar
    const bx = 82, bw = W - 164, by = cy + 80;
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    roundRect(ctx, bx, by, bw, 22, 11);
    ctx.fill();
    if (st.avgPct > 0) {
      ctx.fillStyle = colors[idx % 3];
      const fw = Math.max(22, Math.round((bw * Math.min(100, st.avgPct)) / 100));
      roundRect(ctx, bx + bw - fw, by, fw, 22, 11);
      ctx.fill();
    }

    // 3 sub-metrics
    const subY = cy + 150;
    const subItems = [
      { l: 'عدد الطلاب', v: String(st.uniqueStudents) },
      { l: 'نسبة النجاح', v: st.passRate + '%' },
      { l: 'المتفوّقون 85%+', v: String(topByLevel[st.levelId] || 0) }
    ];
    subItems.forEach((it, j) => {
      const sx = W - 180 - j * 310;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '900 26px Cairo, sans-serif';
      ctx.fillText(it.v, sx, subY);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '700 17px Cairo, sans-serif';
      ctx.fillText(it.l, sx, subY + 34);
    });
  });

  // Overall Tier Distribution Footer Card
  drawTierBars(ctx, 1020, W, appState.results);

  return finalizeCanvasCard(cv, 'مقارنة_المستويات_الثلاثة.png', 'تقرير مقارنة المستويات الثلاثة', W, H);
}

/**
 * 4. FULL SINGLE-EXAM EXECUTIVE REPORT HD CARD
 */
export async function renderExamFullReportCard(examId: string): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = 1350;
  const { cv, ctx } = makeHdCanvas(W, H, 2);
  const ex = appState.exams.find((e) => e.examId === examId);
  const list = appState.results.filter((r) => !examId || r.examId === examId);
  const sorted = list.slice().sort((a, b) => (Number(b.percentage) || 0) - (Number(a.percentage) || 0));
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const avg = list.length ? Math.round(list.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / list.length) : 0;
  const passPct = list.length ? Math.round((list.filter((r) => (Number(r.percentage) || 0) >= passMark).length / list.length) * 100) : 0;
  const cleanPct = list.length ? Math.round((list.filter((r) => (Number(r.violations) || 0) === 0).length / list.length) * 100) : 0;
  const titleStr = ex?.title || sorted[0]?.examTitle || 'تقرير جميع الاختبارات';

  drawReportShell(
    ctx,
    W,
    H,
    'تقرير اختبار شامل',
    titleStr,
    (ex?.subject ? ('المادة: ' + ex.subject + '  •  ') : '') + 'المشاركون: ' + list.length + ' طالب',
    '#B45309',
    '#9A3412'
  );

  drawKpiRow(ctx, 242, W, [
    { label: 'المشاركون', value: String(list.length), color: '#38BDF8' },
    { label: 'متوسط العلامات', value: avg + '%', color: '#F5C451' },
    { label: 'نسبة النجاح', value: passPct + '%', color: '#34D399' },
    { label: 'النزاهة', value: cleanPct + '%', color: '#A78BFA' }
  ]);

  drawTierBars(ctx, 372, W, list);

  // Top 8 students in this exam
  const boxY = 574;
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, boxY, W - 112, 500, 24);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FDE68A';
  ctx.font = '900 22px Cairo, sans-serif';
  ctx.fillText('🥇 أوائل هذا الاختبار', W - 82, boxY + 34);

  const medals = ['🥇', '🥈', '🥉'];
  sorted.slice(0, 8).forEach((r, i) => {
    const ry = boxY + 80 + i * 50;
    ctx.fillStyle = i < 3 ? 'rgba(245,196,81,0.10)' : (i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'transparent');
    roundRect(ctx, 72, ry - 18, W - 144, 40, 10);
    ctx.fill();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = (i < 3 ? '900' : '700') + ' 19px Cairo, sans-serif';
    ctx.fillText((i < 3 ? medals[i] : ((i + 1) + '.')) + '  ' + String(r.studentName || '').slice(0, 34), W - 88, ry);
    ctx.textAlign = 'left';
    const pct = Math.round(Number(r.percentage) || 0);
    ctx.fillStyle = pct >= 85 ? '#34D399' : (pct >= passMark ? '#F5C451' : '#FB7185');
    ctx.font = '900 19px Cairo, sans-serif';
    ctx.fillText(pct + '% (' + r.score + '/' + r.totalPoints + ')', 88, ry);
  });

  // Hardest Question Pedagogical Note
  const psycho = computePsychometrics(list);
  const hardest = psycho.slice().sort((a, b) => a.difficultyP - b.difficultyP)[0];
  const noteY = 1094;
  ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
  ctx.strokeStyle = 'rgba(245, 196, 81, 0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, noteY, W - 112, 120, 20);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FDE68A';
  ctx.font = '900 19px Cairo, sans-serif';
  ctx.fillText('🎯 أبرز نقطة للمراجعة الصفّية:', W - 82, noteY + 36);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 18px Cairo, sans-serif';
  ctx.fillText(
    hardest
      ? ('أصعب سؤال: «' + hardest.text.slice(0, 52) + '» — نسبة الإتقان ' + Math.round(hardest.difficultyP * 100) + '%')
      : 'أداء متوازن ومستقر عبر جميع أسئلة الاختبار.',
    W - 82,
    noteY + 78,
    W - 164
  );

  return finalizeCanvasCard(cv, 'تقرير_اختبار_' + cleanFileSlug(titleStr) + '.png', 'تقرير اختبار: ' + titleStr, W, H);
}

/**
 * 5. ALL-STUDENTS PAGINATED MULTI-CARD ALBUM (10 students per HD card -> Pages 1, 2, 3, 4... shareable ALL AT ONCE!)
 */
export async function renderAllStudentsAlbumCards(levelFilter: LevelId | 'all' = 'all'): Promise<RenderedReportCard[]> {
  await ensureFontsLoaded();
  const full = buildCumulativeDirectory(appState.results, 'avg', '');
  const list = levelFilter === 'all' ? full : full.filter((s) => s.levelId === levelFilter);
  if (!list.length) return [];

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const overallAvg = Math.round(list.reduce((s, x) => s + x.avgPct, 0) / list.length);
  const lvLabel = levelFilter === 'all'
    ? 'جميع الطلاب'
    : (getActiveLevelMeta().find((m) => m.id === levelFilter)?.label || levelFilter);
  const cards: RenderedReportCard[] = [];

  for (let p = 0; p < totalPages; p++) {
    const W = 1080, H = 1350;
    const { cv, ctx } = makeHdCanvas(W, H, 2);
    const slice = list.slice(p * pageSize, (p + 1) * pageSize);

    drawReportShell(
      ctx,
      W,
      H,
      'كشف ' + lvLabel + ' • بطاقة ' + (p + 1) + ' من ' + totalPages,
      'التقرير التراكمي الشامل للطلاب',
      'الإجمالي: ' + list.length + ' طالب  •  المتوسط العام: ' + overallAvg + '%  •  صفحة ' + (p + 1) + '/' + totalPages,
      '#0F766E',
      '#064E3B'
    );

    const tblY = 248;
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, 56, tblY, W - 112, 960, 24);
    ctx.fill();
    ctx.stroke();

    // Header bar
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, 72, tblY + 18, W - 144, 52, 12);
    ctx.fill();
    ctx.direction = 'rtl';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FDE68A';
    ctx.font = '900 18px Cairo, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('الترتيب واسم الطالب', W - 92, tblY + 44);
    ctx.textAlign = 'center';
    ctx.fillText('الاختبارات', 390, tblY + 44);
    ctx.fillText('الاتجاه', 260, tblY + 44);
    ctx.textAlign = 'left';
    ctx.fillText('المعدل', 92, tblY + 44);

    const medals = ['🥇', '🥈', '🥉'];
    slice.forEach((s, i) => {
      const globalRank = p * pageSize + i;
      const ry = tblY + 114 + i * 84;
      ctx.fillStyle = globalRank < 3 ? 'rgba(245,196,81,0.11)' : (i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'transparent');
      roundRect(ctx, 72, ry - 30, W - 144, 68, 14);
      ctx.fill();

      const tr = computeStudentTrend(s.displayName, appState.results);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = (globalRank < 3 ? '900' : '800') + ' 20px Cairo, sans-serif';
      const rk = globalRank < 3 ? medals[globalRank] : ((globalRank + 1) + '.');
      ctx.fillText(rk + '  ' + s.displayName.slice(0, 30), W - 92, ry - 6);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '700 14px Cairo, sans-serif';
      ctx.fillText(s.levelId + ' • المحصلة: ' + s.totalScore + '/' + s.totalMax, W - 92, ry + 19);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '800 19px Cairo, sans-serif';
      ctx.fillText(String(s.examCount), 390, ry);

      ctx.fillStyle = tr.direction === 'up' ? '#34D399' : (tr.direction === 'down' ? '#FB7185' : '#94A3B8');
      ctx.font = '900 18px Cairo, sans-serif';
      ctx.fillText(tr.direction === 'single' ? '•' : (tr.symbol + ' ' + tr.label), 260, ry);

      ctx.textAlign = 'left';
      ctx.fillStyle = s.avgPct >= 85 ? '#34D399' : (s.avgPct >= passMark ? '#F5C451' : '#FB7185');
      ctx.font = '900 24px Cairo, sans-serif';
      ctx.fillText(s.avgPct + '%', 92, ry);
    });

    cards.push(
      finalizeCanvasCard(
        cv,
        'كشف_' + cleanFileSlug(lvLabel) + '_صفحة_' + (p + 1) + '.png',
        'كشف ' + lvLabel + ' (' + (p + 1) + '/' + totalPages + ')',
        W,
        H
      )
    );
  }
  return cards;
}

/**
 * 6. UNIFIED VISUAL REPORTS, COMPARISONS & BATCH HD SHARE STUDIO MODAL
 */

function maskStudentLabel(name: string, idx: number, privacyMask?: boolean): string {
  if (!privacyMask) return name;
  return 'طالب #' + (idx + 1);
}

/**
 * Arabic Excel-Ready CSV Export (UTF-8 BOM + Formula-Injection Safe via csvSafeCell).
 */
export function exportReportsExcelCsv(levelFilter: LevelId | 'all' = 'all'): void {
  const full = buildCumulativeDirectory(appState.results, 'avg', '');
  const list = levelFilter === 'all' ? full : full.filter((s) => s.levelId === levelFilter);
  if (!list.length) {
    toast('لا توجد بيانات طلاب للتصدير بعد.', 'warn');
    return;
  }
  const header = ['الترتيب', 'اسم الطالب', 'المستوى', 'عدد الاختبارات', 'المعدل %', 'المحصلة', 'الحد الأقصى', 'الاتجاه', 'التقدير', 'المخالفات'];
  const rows = list.map((s, idx) => {
    const tr = computeStudentTrend(s.displayName, appState.results);
    return [
      String(idx + 1),
      s.displayName,
      s.levelId,
      String(s.examCount),
      String(s.avgPct),
      String(s.totalScore),
      String(s.totalMax),
      tr.direction === 'single' ? 'اختبار واحد' : (tr.symbol + ' ' + tr.label),
      resolveGradeLabel(s.avgPct),
      String(s.totalViolations)
    ].map((c) => csvSafeCell(c)).join(',');
  });
  const csv = '\uFEFF' + [header.map((c) => csvSafeCell(c)).join(','), ...rows].join('\r\n');
  triggerBlobDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), 'تقرير_طلاب_التوحيد_' + levelFilter + '_' + Date.now() + '.csv');
  toast('✅ تم تصدير جدول التقارير لـ Excel (عربي UTF-8 BOM) بنجاح!', 'ok');
}

/**
 * 6. COMPARE 2–4 STUDENTS SIDE-BY-SIDE HD CARD
 */
export async function renderStudentsComparisonCard(
  studentNames: string[],
  opts: ReportRenderOpts = {}
): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const scale = opts.scale || 2;
  const W = 1080, H = opts.ratio === '1:1' ? 1080 : 1350;
  const { cv, ctx } = makeHdCanvas(W, H, scale);
  const picked = studentNames.slice(0, 4);
  const palette = ['#38BDF8', '#34D399', '#F5C451', '#C084FC'];

  drawReportShell(
    ctx,
    W,
    H,
    'مقارنة طلاب جنباً إلى جنب',
    'مقارنة الأداء والتطور (' + picked.length + ' طلاب)',
    'مقارنة مباشرة للمعدلات ومنحنى التطور عبر الاختبارات',
    '#6366F1',
    '#1D4ED8'
  );

  const series = picked.map((nm, idx) => {
    const norm = normAr(nm);
    const hist = appState.results.filter((r) => normAr(r.studentName) === norm).slice().reverse();
    const pcts = hist.map((r) => Math.max(0, Math.min(100, Math.round(Number(r.percentage) || 0))));
    const avg = pcts.length ? Math.round(pcts.reduce((s, v) => s + v, 0) / pcts.length) : 0;
    const tr = computeStudentTrend(nm, appState.results);
    return {
      name: maskStudentLabel(nm, idx, opts.privacyMask),
      color: palette[idx % palette.length],
      pcts: pcts.slice(-6),
      avg,
      count: hist.length,
      trend: tr
    };
  });

  // Top KPI Comparison Cards (up to 4)
  drawKpiRow(
    ctx,
    240,
    W,
    series.map((s) => ({
      label: s.name.slice(0, 14) + ' (' + s.count + ')',
      value: s.avg + '%',
      color: s.color
    }))
  );

  // Multi-Line Comparison Chart
  const chX = 56, chY = 370, chW = W - 112, chH = H === 1080 ? 340 : 420;
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.strokeStyle = 'rgba(99,102,241,0.34)';
  ctx.lineWidth = 2;
  roundRect(ctx, chX, chY, chW, chH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '900 21px Cairo, sans-serif';
  ctx.fillText('📈 منحنى المقارنة المباشرة (آخر 6 اختبارات لكل طالب)', chX + chW - 24, chY + 34);

  const maxPts = Math.max(1, ...series.map((s) => s.pcts.length));
  const gx1 = chX + 68, gx2 = chX + chW - 68, gy1 = chY + 74, gy2 = chY + chH - 54;
  [100, 75, 50, 25].forEach((val) => {
    const yy = gy2 - ((val / 100) * (gy2 - gy1));
    ctx.strokeStyle = 'rgba(148,163,184,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(gx1 - 10, yy);
    ctx.lineTo(gx2 + 10, yy);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748B';
    ctx.font = '700 13px Cairo, sans-serif';
    ctx.fillText(val + '%', gx1 - 16, yy + 4);
  });

  series.forEach((s) => {
    if (!s.pcts.length) return;
    const pts = s.pcts.map((pct, i) => ({
      x: maxPts === 1 ? (gx1 + gx2) / 2 : gx1 + (i * (gx2 - gx1)) / Math.max(1, maxPts - 1),
      y: gy2 - (pct / 100) * (gy2 - gy1),
      pct
    }));
    if (pts.length >= 2) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 4.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
    }
    pts.forEach((p) => {
      ctx.fillStyle = s.color;
      ctx.strokeStyle = '#071124';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  });

  for (let i = 0; i < maxPts; i++) {
    const lx = maxPts === 1 ? (gx1 + gx2) / 2 : gx1 + (i * (gx2 - gx1)) / Math.max(1, maxPts - 1);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 15px Cairo, sans-serif';
    ctx.fillText('ت ' + (i + 1), lx, gy2 + 24);
  }

  // Comparison Summary Rows
  const boxY = chY + chH + 22;
  const boxH = H - 126 - boxY;
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, boxY, W - 112, Math.max(140, boxH), 22);
  ctx.fill();
  ctx.stroke();

  series.forEach((s, idx) => {
    const ry = boxY + 42 + idx * 54;
    if (ry > boxY + boxH - 20) return;
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    roundRect(ctx, 72, ry - 20, W - 144, 44, 12);
    ctx.fill();

    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(W - 92, ry, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 19px Cairo, sans-serif';
    ctx.fillText(s.name.slice(0, 30), W - 112, ry);

    ctx.textAlign = 'left';
    ctx.fillStyle = s.color;
    ctx.font = '900 19px Cairo, sans-serif';
    const trStr = s.trend.direction === 'single' ? '' : (' • ' + s.trend.symbol + ' ' + s.trend.label);
    ctx.fillText('المعدل ' + s.avg + '% (' + s.count + ' اختبارات)' + trStr, 92, ry);
  });

  return finalizeCanvasCard(cv, 'مقارنة_' + picked.length + '_طلاب.png', 'مقارنة طلاب جنباً إلى جنب', W, H);
}

/**
 * 7. BEFORE vs AFTER EXAM COMPARISON HD CARD (Measures Teaching Impact!)
 */
export async function renderBeforeAfterExamCard(
  examBeforeId: string,
  examAfterId: string,
  opts: ReportRenderOpts = {}
): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const scale = opts.scale || 2;
  const W = 1080, H = opts.ratio === '1:1' ? 1080 : 1350;
  const { cv, ctx } = makeHdCanvas(W, H, scale);
  const exA = appState.exams.find((e) => e.examId === examBeforeId);
  const exB = appState.exams.find((e) => e.examId === examAfterId);
  const resA = appState.results.filter((r) => r.examId === examBeforeId);
  const resB = appState.results.filter((r) => r.examId === examAfterId);
  const passMark = Number(appState.settings.defaultPassMark || 60);

  const avgA = resA.length ? Math.round(resA.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / resA.length) : 0;
  const avgB = resB.length ? Math.round(resB.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / resB.length) : 0;
  const diffAvg = avgB - avgA;
  const passA = resA.length ? Math.round((resA.filter((r) => (Number(r.percentage) || 0) >= passMark).length / resA.length) * 100) : 0;
  const passB = resB.length ? Math.round((resB.filter((r) => (Number(r.percentage) || 0) >= passMark).length / resB.length) * 100) : 0;

  drawReportShell(
    ctx,
    W,
    H,
    'مقارنة قبلي ⇄ بعدي',
    'تقرير أثر الشرح والمراجعة بين اختبارَين',
    (exA?.title || 'الاختبار الأول').slice(0, 24) + '  ⇄  ' + (exB?.title || 'الاختبار الثاني').slice(0, 24),
    '#0D9488',
    '#0369A1'
  );

  drawKpiRow(ctx, 242, W, [
    { label: 'متوسط القبلي', value: avgA + '%', color: '#94A3B8' },
    { label: 'متوسط البعدي', value: avgB + '%', color: '#38BDF8' },
    { label: 'صافي التطوّر', value: (diffAvg >= 0 ? '+' : '') + diffAvg + '%', color: diffAvg >= 0 ? '#34D399' : '#FB7185' },
    { label: 'تغيّر النجاح', value: passA + '% → ' + passB + '%', color: '#F5C451' }
  ]);

  // Matched students growth list
  const mapA = new Map<string, { name: string; pct: number }>();
  resA.forEach((r) => mapA.set(normAr(r.studentName), { name: r.studentName, pct: Math.round(Number(r.percentage) || 0) }));
  const matched: Array<{ name: string; a: number; b: number; delta: number }> = [];
  resB.forEach((r) => {
    const prev = mapA.get(normAr(r.studentName));
    if (prev) {
      const bVal = Math.round(Number(r.percentage) || 0);
      matched.push({ name: r.studentName, a: prev.pct, b: bVal, delta: bVal - prev.pct });
    }
  });
  matched.sort((x, y) => y.delta - x.delta);

  const boxY = 376, boxH = H - 510;
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, boxY, W - 112, boxH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FDE68A';
  ctx.font = '900 22px Cairo, sans-serif';
  ctx.fillText('🚀 أبرز قفزات الطلاب المشتركين بين الاختبارين (' + matched.length + ' طالب)', W - 82, boxY + 36);

  const maxRows = H === 1080 ? 7 : 10;
  if (!matched.length) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 20px Cairo, sans-serif';
    ctx.fillText('اختر اختبارَين مختلفَين شارك فيهما نفس الطلاب لعرض القفزات الفردية.', W / 2, boxY + boxH / 2);
  } else {
    matched.slice(0, maxRows).forEach((m, idx) => {
      const ry = boxY + 86 + idx * 54;
      if (ry > boxY + boxH - 22) return;
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'transparent';
      roundRect(ctx, 72, ry - 20, W - 144, 44, 12);
      ctx.fill();

      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 19px Cairo, sans-serif';
      ctx.fillText((idx + 1) + '. ' + maskStudentLabel(m.name, idx, opts.privacyMask).slice(0, 30), W - 88, ry);

      ctx.textAlign = 'left';
      ctx.fillStyle = m.delta >= 0 ? '#34D399' : '#FB7185';
      ctx.font = '900 19px Cairo, sans-serif';
      ctx.fillText(m.a + '% → ' + m.b + '%  (' + (m.delta >= 0 ? '+' : '') + m.delta + '%)', 88, ry);
    });
  }

  return finalizeCanvasCard(cv, 'مقارنة_قبلي_بعدي.png', 'مقارنة اختبار قبلي ⇄ بعدي', W, H);
}

/**
 * 8. MOST IMPROVED STUDENTS HONOR CARD (`الأكثر تطوّراً وتحسّناً`)
 */
export async function renderMostImprovedCard(opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const scale = opts.scale || 2;
  const W = 1080, H = opts.ratio === '1:1' ? 1080 : 1350;
  const { cv, ctx } = makeHdCanvas(W, H, scale);
  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');

  const improvers = allDir
    .map((s) => {
      const tr = computeStudentTrend(s.displayName, appState.results);
      return { name: s.displayName, avg: s.avgPct, level: s.levelId, count: s.examCount, delta: tr.delta, trend: tr };
    })
    .filter((x) => x.count >= 2 && x.delta > 0)
    .sort((a, b) => (b.delta - a.delta) || (b.avg - a.avg));

  drawReportShell(
    ctx,
    W,
    H,
    'لوحة شرف الأكثر تطوّراً',
    'نجوم التحسّن والقفزة الأكاديمية',
    'تشجيع الطلاب الذين حققوا أعلى قفزة بين آخر اختبارين (' + improvers.length + ' متطوّر)',
    '#059669',
    '#B45309'
  );

  const boxY = 248, boxH = H - 382;
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.strokeStyle = 'rgba(52,211,153,0.30)';
  ctx.lineWidth = 2;
  roundRect(ctx, 56, boxY, W - 112, boxH, 26);
  ctx.fill();
  ctx.stroke();

  const medals = ['🌟', '🚀', '🏆'];
  const maxRows = H === 1080 ? 8 : 11;
  if (!improvers.length) {
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 22px Cairo, sans-serif';
    ctx.fillText('ستظهر لوحة الأكثر تطوّراً فور تقديم الطلاب لاختبارَين على الأقل.', W / 2, boxY + boxH / 2);
  } else {
    improvers.slice(0, maxRows).forEach((st, idx) => {
      const ry = boxY + 58 + idx * 72;
      if (ry > boxY + boxH - 30) return;
      ctx.fillStyle = idx < 3 ? 'rgba(16,185,129,0.14)' : 'rgba(255,255,255,0.035)';
      roundRect(ctx, 74, ry - 26, W - 148, 56, 14);
      ctx.fill();

      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = (idx < 3 ? '900' : '800') + ' 21px Cairo, sans-serif';
      const rk = idx < 3 ? medals[idx] : ((idx + 1) + '.');
      ctx.fillText(rk + '  ' + maskStudentLabel(st.name, idx, opts.privacyMask).slice(0, 30), W - 92, ry - 2);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '700 14px Cairo, sans-serif';
      ctx.fillText(st.level + ' • المعدل الحالي: ' + st.avg + '%', W - 92, ry + 20);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#34D399';
      ctx.font = '900 24px Cairo, sans-serif';
      ctx.fillText('↗ +' + st.delta + '%', 92, ry + 4);
    });
  }

  return finalizeCanvasCard(cv, 'لوحة_الأكثر_تطورا.png', 'لوحة شرف الأكثر تطوّراً وتحسّناً', W, H);
}

export function openVisualReportsStudioModal(initial: {
  tab?: ReportStudioTab;
  studentName?: string;
  levelId?: LevelId;
  examId?: string;
} = {}): void {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;

  t.textContent = '📊 استوديو التقارير والمقارنات والمشاركة الجماعية (HD)';
  b.innerHTML = '';

  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');
  const metas = getActiveLevelMeta();

  const wsSaved = loadWorkspacePrefs();
  const validTabs: ReportStudioTab[] = ['student', 'batch', 'level', 'exam', 'all', 'compare'];
  const savedTab = validTabs.includes(wsSaved.lastReportTab as ReportStudioTab) ? (wsSaved.lastReportTab as ReportStudioTab) : 'student';
  let activeTab: ReportStudioTab = initial.tab || savedTab;
  let selStudent = initial.studentName || allDir[0]?.displayName || '';
  let selLevel: LevelId | 'compare' = initial.levelId || 'L1';
  let selExamId = initial.examId || appState.exams[0]?.examId || '';
  let selExamBeforeId = appState.exams[1]?.examId || appState.exams[0]?.examId || '';
  let selExamAfterId = appState.exams[0]?.examId || '';
  let selCompareMode: 'students' | 'exams' | 'improved' = 'improved';
  let selAllLevel: LevelId | 'all' = 'all';
  let repScale: ReportQualityScale = 2;
  let repRatio: ReportRatioMode = '4:5';
  let repPrivacyMask = false;
  let repCustomNote = '';
  const batchSelected = new Set<string>(allDir.slice(0, 6).map((s) => s.displayName));
  let lastPreviewCard: RenderedReportCard | null = null;

  // Mode Tabs Strip (6 Comprehensive Modes!)
  const tabStrip = document.createElement('div');
  tabStrip.id = 'rep-studio-tabs';
  tabStrip.className = 'h-strip';
  tabStrip.style.marginBottom = '8px';
  const tabs: Array<{ id: ReportStudioTab; label: string }> = [
    { id: 'student', label: '👤 تطور طالب' },
    { id: 'batch',   label: '📦 عدة طلاب (دفعة)' },
    { id: 'compare', label: '⚖️ مقارنات وتطوّر' },
    { id: 'level',   label: '🎯 مستوى / مقارنة' },
    { id: 'exam',    label: '📝 تقرير اختبار' },
    { id: 'all',     label: '📚 جميع الطلاب' }
  ];

  // Compact Export Options Strip (HD 2x / 4K 3x + 4:5 / 1:1 + Privacy Mask + Excel CSV)
  const optBar = document.createElement('div');
  optBar.id = 'rep-opt-bar';
  optBar.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:8px;';
  const qSel = document.createElement('select');
  qSel.id = 'rep-quality-sel';
  qSel.className = 'select';
  qSel.style.cssText = 'width:auto;padding:5px 8px;font-size:0.72rem;';
  qSel.innerHTML = '<option value="2">دقة HD 2x (سريع واتساب)</option><option value="3">دقة 4K 3x (طباعة فائقة)</option>';
  const rSel = document.createElement('select');
  rSel.id = 'rep-ratio-sel';
  rSel.className = 'select';
  rSel.style.cssText = 'width:auto;padding:5px 8px;font-size:0.72rem;';
  rSel.innerHTML = '<option value="4:5">مقاس 4:5</option><option value="1:1">مقاس 1:1 مربع</option>';
  const privLbl = document.createElement('label');
  privLbl.className = 'nt-mini-chk';
  const privChk = document.createElement('input');
  privChk.id = 'rep-privacy-chk';
  privChk.type = 'checkbox';
  const privTxt = document.createElement('span');
  privTxt.textContent = '🔒 إخفاء الأسماء';
  privLbl.append(privChk, privTxt);
  const excelBtn = makeBtn('📑 Excel CSV', 'btn-outline btn-xs', () => exportReportsExcelCsv(selAllLevel));
  optBar.append(qSel, rSel, privLbl, excelBtn);

  // Live HD Preview Stage
  const prevWrap = document.createElement('div');
  prevWrap.id = 'rep-preview-wrap';
  prevWrap.style.cssText = 'border-radius:16px;overflow:hidden;border:1.5px solid var(--border);background:#071124;margin-bottom:10px;text-align:center;';
  const prevImg = document.createElement('img');
  prevImg.id = 'rep-preview-img';
  prevImg.alt = 'معاينة التقرير';
  prevImg.style.cssText = 'width:100%;max-height:360px;object-fit:contain;display:block;margin:0 auto;';
  const prevStatus = document.createElement('div');
  prevStatus.className = 'muted';
  prevStatus.style.cssText = 'padding:8px;font-size:0.74rem;font-weight:800;';
  prevWrap.append(prevImg, prevStatus);

  const controlsHost = document.createElement('div');
  controlsHost.id = 'rep-controls-host';

  b.append(tabStrip, optBar, prevWrap, controlsHost);
  $('modal-sheet')?.classList.remove('hidden');

  const updatePreview = async () => {
    prevStatus.textContent = 'جارٍ رسم البطاقة عالية الدقة (2160×2700)...';
    try {
      let card: RenderedReportCard | null = null;
      const rOpts: ReportRenderOpts = { scale: repScale, ratio: repRatio, privacyMask: repPrivacyMask, customNote: repCustomNote };
      if (activeTab === 'student') {
        if (!selStudent) { prevImg.src = ''; prevStatus.textContent = 'لا توجد نتائج طلاب بعد لعرض المعاينة.'; lastPreviewCard = null; return; }
        card = await renderStudentProgressReportCard(selStudent, undefined, rOpts);
      } else if (activeTab === 'batch') {
        const first = Array.from(batchSelected)[0] || allDir[0]?.displayName || '';
        if (!first) { prevImg.src = ''; prevStatus.textContent = 'اختر طالباً واحداً على الأقل للمعاينة.'; lastPreviewCard = null; return; }
        card = await renderStudentProgressReportCard(first, 1, rOpts);
      } else if (activeTab === 'compare') {
        if (selCompareMode === 'students') {
          const picked = Array.from(batchSelected).slice(0, 4);
          card = await renderStudentsComparisonCard(picked.length ? picked : allDir.slice(0, 4).map((s) => s.displayName), rOpts);
        } else if (selCompareMode === 'exams') {
          card = await renderBeforeAfterExamCard(selExamBeforeId, selExamAfterId, rOpts);
        } else {
          card = await renderMostImprovedCard(rOpts);
        }
      } else if (activeTab === 'level') {
        card = selLevel === 'compare'
          ? await renderLevelsComparisonReportCard()
          : await renderLevelStandaloneReportCard(selLevel);
      } else if (activeTab === 'exam') {
        card = await renderExamFullReportCard(selExamId);
      } else {
        const album = await renderAllStudentsAlbumCards(selAllLevel);
        card = album[0] || null;
        if (!card) { prevImg.src = ''; prevStatus.textContent = 'لا توجد بيانات طلاب في هذا النطاق بعد.'; lastPreviewCard = null; return; }
      }
      lastPreviewCard = card;
      prevImg.src = card.dataUrl;
      prevStatus.textContent = '✅ ' + card.title + ' • دقة فائقة (' + (card.W * repScale) + '×' + (card.H * repScale) + ')';
    } catch (_) {
      prevStatus.textContent = 'تعذّر توليد المعاينة حالياً.';
    }
  };

  const renderControls = () => {
    tabStrip.innerHTML = '';
    tabs.forEach((tb) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn' + (activeTab === tb.id ? ' active' : '');
      btn.dataset.repTab = tb.id;
      btn.textContent = tb.label;
      btn.onclick = () => { haptic(); activeTab = tb.id; saveWorkspacePrefs({ lastReportTab: tb.id }); renderControls(); void updatePreview(); };
      tabStrip.appendChild(btn);
    });

    controlsHost.innerHTML = '';

    if (activeTab === 'student') {
      const sel = document.createElement('select');
      sel.id = 'rep-stu-sel';
      sel.className = 'select mb-10';
      sel.innerHTML = allDir.length
        ? allDir.map((s, i) => '<option value="' + esc(s.displayName) + '">' + (i + 1) + '. ' + esc(s.displayName) + ' (' + s.avgPct + '% • ' + s.examCount + ' اختبارات)</option>').join('')
        : '<option value="">لا يوجد طلاب بعد</option>';
      if (selStudent) sel.value = selStudent;
      sel.onchange = () => { selStudent = sel.value; void updatePreview(); };
      controlsHost.appendChild(sel);
      const noteIn = document.createElement('input');
      noteIn.id = 'rep-custom-note';
      noteIn.className = 'input mb-10';
      noteIn.type = 'text';
      noteIn.placeholder = '✏️ توصية تربوية مخصّصة أسفل البطاقة (اختياري)...';
      noteIn.value = repCustomNote;
      noteIn.onchange = () => { repCustomNote = noteIn.value; void updatePreview(); };
      controlsHost.appendChild(noteIn);

      const row = document.createElement('div');
      row.className = 'grid-2';
      row.append(
        makeBtn('📲 مشاركة البطاقة HD', 'btn-success btn-sm', async () => {
          if (!lastPreviewCard) await updatePreview();
          if (!lastPreviewCard) return;
          await shareBase64File(lastPreviewCard.filename, lastPreviewCard.b64Data, 'image/png', lastPreviewCard.title, 'تقرير تطور الطالب: ' + selStudent);
        }),
        makeBtn('💾 حفظ الصورة HD', 'btn-primary btn-sm', async () => {
          if (!lastPreviewCard) await updatePreview();
          if (!lastPreviewCard) return;
          triggerBlobDownload(new Blob([dataUrlToUint8(lastPreviewCard.dataUrl) as BlobPart], { type: 'image/png' }), lastPreviewCard.filename);
          toast('✅ تم حفظ بطاقة تطور الطالب بدقة HD!', 'ok');
        })
      );
      controlsHost.appendChild(row);
      return;
    }

    if (activeTab === 'batch') {
      const passMark = Number(appState.settings.defaultPassMark || 60);
      const qBar = document.createElement('div');
      qBar.className = 'h-strip';
      qBar.style.marginBottom = '8px';
      const applyBatchPreset = (fn: (s: typeof allDir[number]) => boolean) => {
        batchSelected.clear();
        allDir.filter(fn).forEach((s) => batchSelected.add(s.displayName));
        renderControls();
        void updatePreview();
      };
      qBar.append(
        makeBtn('الكل (' + allDir.length + ')', 'chip-btn', () => applyBatchPreset(() => true)),
        makeBtn('متفوّقون 85%+', 'chip-btn', () => applyBatchPreset((s) => s.avgPct >= 85)),
        makeBtn('متابعة', 'chip-btn', () => applyBatchPreset((s) => s.avgPct < passMark)),
        ...metas.map((m) => makeBtn(m.id, 'chip-btn', () => applyBatchPreset((s) => s.levelId === m.id))),
        makeBtn('إلغاء الكل', 'chip-btn', () => applyBatchPreset(() => false))
      );
      controlsHost.appendChild(qBar);

      const listBox = document.createElement('div');
      listBox.id = 'rep-batch-list';
      listBox.style.cssText = 'max-height:190px;overflow-y:auto;border:1px solid var(--border);border-radius:14px;padding:6px;margin-bottom:10px;background:var(--surface-2);';
      if (!allDir.length) {
        listBox.innerHTML = '<div class="muted" style="text-align:center;padding:10px;">لا توجد نتائج طلاب بعد.</div>';
      } else {
        allDir.forEach((s, i) => {
          const lbl = document.createElement('label');
          lbl.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border-radius:10px;cursor:pointer;font-size:0.78rem;font-weight:800;';
          const left = document.createElement('span');
          left.style.cssText = 'display:flex;align-items:center;gap:8px;';
          const chk = document.createElement('input');
          chk.type = 'checkbox';
          chk.checked = batchSelected.has(s.displayName);
          chk.onchange = () => {
            if (chk.checked) batchSelected.add(s.displayName);
            else batchSelected.delete(s.displayName);
            cntEl.textContent = 'المحدّد للمشاركة الجماعية: ' + batchSelected.size + ' طالب';
          };
          left.append(chk, document.createTextNode((i + 1) + '. ' + s.displayName));
          const bdg = document.createElement('span');
          bdg.className = 'badge ' + (s.avgPct >= 85 ? 'b-ok' : (s.avgPct >= passMark ? 'b-primary' : 'b-warn'));
          bdg.textContent = s.avgPct + '%';
          lbl.append(left, bdg);
          listBox.appendChild(lbl);
        });
      }
      const cntEl = document.createElement('div');
      cntEl.className = 'muted';
      cntEl.style.cssText = 'font-size:0.76rem;font-weight:900;margin-bottom:8px;text-align:center;';
      cntEl.textContent = 'المحدّد للمشاركة الجماعية: ' + batchSelected.size + ' طالب';
      controlsHost.append(listBox, cntEl);

      const runBatch = async (mode: 'share' | 'zip') => {
        const names = Array.from(batchSelected);
        if (!names.length) { toast('اختر طالباً واحداً على الأقل.', 'warn'); return; }
        setBusy(true, 'جارٍ توليد ' + names.length + ' بطاقة تطور عالية الدقة (1/' + names.length + ')...');
        try {
          const batchItems: BatchShareFileItem[] = [];
          for (let i = 0; i < names.length; i++) {
            setBusy(true, 'جارٍ توليد بطاقة الطالب ' + (i + 1) + ' من ' + names.length + ': ' + names[i]);
            const card = await renderStudentProgressReportCard(names[i], i + 1, { scale: repScale, ratio: repRatio, privacyMask: repPrivacyMask, customNote: repCustomNote });
            batchItems.push({ filename: card.filename, b64Data: card.b64Data, mime: 'image/png' });
            await new Promise((res) => setTimeout(res, 12));
          }
          setBusy(false);
          if (mode === 'zip') {
            const zipBytes = buildZipUint8(batchItems.map((it) => ({ name: it.filename, bytes: dataUrlToUint8('data:image/png;base64,' + it.b64Data) })));
            triggerBlobDownload(new Blob([zipBytes as BlobPart], { type: 'application/zip' }), 'بطاقات_تطور_الطلاب_' + names.length + '_HD.zip');
            toast('✅ تم حفظ ' + names.length + ' بطاقة تطور عالية الدقة في ملف ZIP!', 'ok');
          } else {
            await shareMultipleBase64Files(batchItems, 'تطور مستوى الطلاب (' + names.length + ')', 'بطاقات تطور مستوى الطلاب 1..' + names.length + ' — ' + appState.settings.schoolName, 'تطور_الطلاب_HD.zip');
          }
        } finally {
          setBusy(false);
        }
      };

      const actRow = document.createElement('div');
      actRow.className = 'grid-2';
      actRow.append(
        makeBtn('📲 مشاركة الكل دفعة واحدة (HD)', 'btn-success btn-sm', () => void runBatch('share')),
        makeBtn('📦 تنزيل الكل ZIP (HD)', 'btn-gold btn-sm', () => void runBatch('zip'))
      );
      controlsHost.appendChild(actRow);
      return;
    }

    if (activeTab === 'compare') {
      const mStrip = document.createElement('div');
      mStrip.className = 'h-strip';
      mStrip.style.marginBottom = '8px';
      ([
        { id: 'improved' as const, label: '🚀 الأكثر تطوّراً' },
        { id: 'students' as const, label: '👥 مقارنة 2–4 طلاب' },
        { id: 'exams' as const, label: '📊 قبلي ⇄ بعدي (اختباران)' }
      ]).forEach((m) => {
        const b2 = document.createElement('button');
        b2.type = 'button';
        b2.className = 'chip-btn' + (selCompareMode === m.id ? ' active' : '');
        b2.dataset.cmpMode = m.id;
        b2.textContent = m.label;
        b2.onclick = () => { selCompareMode = m.id; renderControls(); void updatePreview(); };
        mStrip.appendChild(b2);
      });
      controlsHost.appendChild(mStrip);

      if (selCompareMode === 'exams') {
        const exGrid = document.createElement('div');
        exGrid.className = 'grid-2';
        exGrid.style.marginBottom = '8px';
        const mkExSel = (curVal: string, onCh: (v: string) => void) => {
          const s = document.createElement('select');
          s.className = 'select';
          s.innerHTML = appState.exams.length
            ? appState.exams.map((e) => '<option value="' + esc(e.examId) + '">' + esc(e.title) + '</option>').join('')
            : '<option value="">لا توجد اختبارات</option>';
          if (curVal) s.value = curVal;
          s.onchange = () => { onCh(s.value); void updatePreview(); };
          return s;
        };
        exGrid.append(
          mkExSel(selExamBeforeId, (v) => { selExamBeforeId = v; }),
          mkExSel(selExamAfterId, (v) => { selExamAfterId = v; })
        );
        controlsHost.appendChild(exGrid);
      }

      const row = document.createElement('div');
      row.className = 'grid-2';
      row.append(
        makeBtn('📲 مشاركة بطاقة المقارنة HD', 'btn-success btn-sm', async () => {
          if (!lastPreviewCard) await updatePreview();
          if (!lastPreviewCard) return;
          await shareBase64File(lastPreviewCard.filename, lastPreviewCard.b64Data, 'image/png', lastPreviewCard.title, lastPreviewCard.title);
        }),
        makeBtn('💾 حفظ البطاقة HD', 'btn-primary btn-sm', async () => {
          if (!lastPreviewCard) await updatePreview();
          if (!lastPreviewCard) return;
          triggerBlobDownload(new Blob([dataUrlToUint8(lastPreviewCard.dataUrl) as BlobPart], { type: 'image/png' }), lastPreviewCard.filename);
          toast('✅ تم حفظ بطاقة المقارنة بنجاح!', 'ok');
        })
      );
      controlsHost.appendChild(row);
      return;
    }

    if (activeTab === 'level') {
      const lvStrip = document.createElement('div');
      lvStrip.className = 'h-strip';
      lvStrip.style.marginBottom = '10px';
      ([
        ...metas.map((m) => ({ id: m.id as LevelId | 'compare', label: m.id + ': ' + m.label.slice(0, 16) })),
        { id: 'compare' as const, label: '⚖️ مقارنة الـ 3 مستويات' }
      ]).forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip-btn' + (selLevel === opt.id ? ' active' : '');
        btn.textContent = opt.label;
        btn.onclick = () => { selLevel = opt.id; renderControls(); void updatePreview(); };
        lvStrip.appendChild(btn);
      });
      controlsHost.appendChild(lvStrip);

      const row = document.createElement('div');
      row.className = 'grid-2';
      row.style.marginBottom = '8px';
      row.append(
        makeBtn('📲 مشاركة هذه البطاقة HD', 'btn-success btn-sm', async () => {
          if (!lastPreviewCard) await updatePreview();
          if (!lastPreviewCard) return;
          await shareBase64File(lastPreviewCard.filename, lastPreviewCard.b64Data, 'image/png', lastPreviewCard.title, lastPreviewCard.title);
        }),
        makeBtn('💾 حفظ البطاقة HD', 'btn-primary btn-sm', async () => {
          if (!lastPreviewCard) await updatePreview();
          if (!lastPreviewCard) return;
          triggerBlobDownload(new Blob([dataUrlToUint8(lastPreviewCard.dataUrl) as BlobPart], { type: 'image/png' }), lastPreviewCard.filename);
          toast('✅ تم حفظ بطاقة المستوى بدقة HD!', 'ok');
        })
      );
      controlsHost.appendChild(row);
      controlsHost.appendChild(makeBtn('🚀 مشاركة الـ 3 مستويات + المقارنة (4 صور دفعة واحدة HD)', 'btn-gold btn-block btn-sm', async () => {
        setBusy(true, 'جارٍ توليد 4 بطاقات للمستويات والمقارنة بدقة HD...');
        try {
          const c1 = await renderLevelStandaloneReportCard('L1');
          const c2 = await renderLevelStandaloneReportCard('L2');
          const c3 = await renderLevelStandaloneReportCard('L3');
          const cCmp = await renderLevelsComparisonReportCard();
          setBusy(false);
          await shareMultipleBase64Files(
            [c1, c2, c3, cCmp].map((c) => ({ filename: c.filename, b64Data: c.b64Data, mime: 'image/png' })),
            'تقارير المستويات والمقارنة',
            'تقارير المستويات الثلاثة والمقارنة الشاملة — ' + appState.settings.schoolName,
            'تقارير_المستويات_HD.zip'
          );
        } finally {
          setBusy(false);
        }
      }));
      return;
    }

    if (activeTab === 'exam') {
      const sel = document.createElement('select');
      sel.className = 'select mb-10';
      sel.innerHTML = '<option value="">تقرير عام لكل الاختبارات</option>' +
        appState.exams.map((e) => '<option value="' + esc(e.examId) + '">' + esc(e.title) + ' (' + (e.submissionsCount || 0) + ')</option>').join('');
      sel.value = selExamId;
      sel.onchange = () => { selExamId = sel.value; void updatePreview(); };
      controlsHost.appendChild(sel);

      const row = document.createElement('div');
      row.className = 'grid-2';
      row.append(
        makeBtn('📲 مشاركة تقرير الاختبار HD', 'btn-success btn-sm', async () => {
          if (!lastPreviewCard) await updatePreview();
          if (!lastPreviewCard) return;
          await shareBase64File(lastPreviewCard.filename, lastPreviewCard.b64Data, 'image/png', lastPreviewCard.title, lastPreviewCard.title);
        }),
        makeBtn('💾 حفظ تقرير الاختبار HD', 'btn-primary btn-sm', async () => {
          if (!lastPreviewCard) await updatePreview();
          if (!lastPreviewCard) return;
          triggerBlobDownload(new Blob([dataUrlToUint8(lastPreviewCard.dataUrl) as BlobPart], { type: 'image/png' }), lastPreviewCard.filename);
          toast('✅ تم حفظ تقرير الاختبار بدقة HD!', 'ok');
        })
      );
      controlsHost.appendChild(row);
      return;
    }

    // activeTab === 'all' (Paginated All-Students Album 1, 2, 3, 4...)
    const lvSel = document.createElement('select');
    lvSel.className = 'select mb-10';
    lvSel.innerHTML = '<option value="all">جميع الطلاب (' + allDir.length + ')</option>' +
      metas.map((m) => '<option value="' + m.id + '">' + esc(m.label) + '</option>').join('');
    lvSel.value = selAllLevel;
    lvSel.onchange = () => { selAllLevel = (lvSel.value as LevelId | 'all') || 'all'; void updatePreview(); };
    controlsHost.appendChild(lvSel);

    const row = document.createElement('div');
    row.className = 'grid-2';
    row.append(
      makeBtn('📲 مشاركة كل صفحات الكشف دفعة واحدة (HD)', 'btn-success btn-sm', async () => {
        setBusy(true, 'جارٍ توليد صفحات الكشف التراكمي بدقة HD...');
        try {
          const cards = await renderAllStudentsAlbumCards(selAllLevel);
          setBusy(false);
          if (!cards.length) { toast('لا توجد بيانات طلاب بعد.', 'warn'); return; }
          await shareMultipleBase64Files(
            cards.map((c) => ({ filename: c.filename, b64Data: c.b64Data, mime: 'image/png' })),
            'الكشف الشامل للطلاب',
            'الكشف التراكمي الشامل (' + cards.length + ' صفحات HD) — ' + appState.settings.schoolName,
            'الكشف_الشامل_HD.zip'
          );
        } finally {
          setBusy(false);
        }
      }),
      makeBtn('📦 تنزيل كل الصفحات ZIP (HD)', 'btn-gold btn-sm', async () => {
        setBusy(true, 'جارٍ توليد حزمة صفحات الكشف...');
        try {
          const cards = await renderAllStudentsAlbumCards(selAllLevel);
          setBusy(false);
          if (!cards.length) { toast('لا توجد بيانات طلاب بعد.', 'warn'); return; }
          const zipBytes = buildZipUint8(cards.map((c) => ({ name: c.filename, bytes: dataUrlToUint8(c.dataUrl) })));
          triggerBlobDownload(new Blob([zipBytes as BlobPart], { type: 'application/zip' }), 'الكشف_الشامل_HD.zip');
          toast('✅ تم تنزيل ' + cards.length + ' صفحة عالية الدقة بنجاح!', 'ok');
        } finally {
          setBusy(false);
        }
      })
    );
    controlsHost.appendChild(row);
  };

  qSel.onchange = () => { repScale = (Number(qSel.value) === 3 ? 3 : 2) as ReportQualityScale; void updatePreview(); };
  rSel.onchange = () => { repRatio = (rSel.value === '1:1' ? '1:1' : '4:5') as ReportRatioMode; void updatePreview(); };
  privChk.onchange = () => { repPrivacyMask = privChk.checked; void updatePreview(); };
  renderControls();
  void updatePreview();
}
