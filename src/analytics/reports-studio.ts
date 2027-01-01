import { appState, $, esc, getActiveLevelMeta, normAr, resolveGradeLabel } from '../core/state';
import { makeBtn } from '../core/architecture';
import { computeStudentTrend, loadWorkspacePrefs, saveWorkspacePrefs } from '../core/forty-master-ux';
import {
  haptic,
  setBusy,
  shareBase64File,
  streamBatchShareCards,
  toast,
  triggerBlobDownload
} from '../core/native-bridge';
import { csvSafeCell, dataUrlToUint8 } from '../core/crypto-qr';
import { ensureFontsLoaded, roundRect } from '../studio/renderer';
import { formatDualDate } from '../awards/certificate-engine';
import { buildCumulativeDirectory, computeLevelComparisonStats } from './student-directory';
import { computePsychometrics, computeTestReliabilityStats, computeTimeAccuracyQuadrants, detectAtRiskStudents } from './psychometrics';
import { detectMasteryStreakStudents } from './smart-insights';
import type { LevelId, StudentResult } from '../core/types';

export type ReportStudioTab = 'student' | 'batch' | 'compare' | 'level' | 'exam' | 'all';
export type ReportRatioMode = '4:5' | '1:1';
export type ReportQualityScale = 1.5 | 2 | 3;

export type ReportThemeMode = 'light' | 'dark';

export interface ReportRenderOpts {
  scale?: ReportQualityScale;
  ratio?: ReportRatioMode;
  theme?: ReportThemeMode;
  privacyMask?: boolean;
  customNote?: string;
}

interface ReportThemePalette {
  isLight: boolean;
  bgA: string; bgB: string; bgC: string;
  frameBg: string; cardBg: string; cardBorder: string;
  rowAlt: string; ink: string; muted: string;
  gridLine: string; footerLine: string; footerSign: string;
  green: string; amber: string; rose: string; blue: string;
}

let activeReportTheme: ReportThemeMode = 'light';

function getReportPalette(mode?: ReportThemeMode): ReportThemePalette {
  const isLight = (mode || activeReportTheme) !== 'dark';
  if (isLight) {
    return {
      isLight: true,
      bgA: '#FBF6EE', bgB: '#F5ECE0', bgC: '#EFE2CE',
      frameBg: '#FFFDF9', cardBg: '#FAF3E7', cardBorder: 'rgba(180, 114, 42, 0.26)',
      rowAlt: 'rgba(180, 114, 42, 0.08)', ink: '#26170A', muted: '#705338',
      gridLine: 'rgba(146, 86, 28, 0.16)', footerLine: 'rgba(146, 86, 28, 0.20)', footerSign: '#9A4A0F',
      green: '#15803D', amber: '#B45309', rose: '#BE123C', blue: '#1D4ED8'
    };
  }
  return {
    isLight: false,
    bgA: '#071124', bgB: '#0C1B38', bgC: '#050B17',
    frameBg: '#0B162C', cardBg: 'rgba(255,255,255,0.045)', cardBorder: 'rgba(255,255,255,0.14)',
    rowAlt: 'rgba(255,255,255,0.045)', ink: '#F8FAFC', muted: '#94A3B8',
    gridLine: 'rgba(148,163,184,0.16)', footerLine: 'rgba(255,255,255,0.14)', footerSign: '#F5C451',
    green: '#34D399', amber: '#F5C451', rose: '#FB7185', blue: '#38BDF8'
  };
}

export interface RenderedReportCard {
  filename: string;
  title: string;
  mime: string;
  dataUrl: string;
  b64Data: string;
  W: number;
  H: number;
}

function resolveSafeMobileScale(requested?: ReportQualityScale): number {
  const isMob = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile|wv/i.test(navigator.userAgent || '');
  const s = requested || (isMob ? 1.5 : 2);
  // Clamp mobile scale <= 2.0 (2160x2700 max) so Android WebView NEVER hits OutOfMemoryError!
  return isMob ? Math.min(2, Math.max(1.25, s)) : Math.min(3, Math.max(1.5, s));
}

function makeHdCanvas(W = 1080, H = 1350, scale?: ReportQualityScale): { cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D; actualScale: number } {
  const actualScale = resolveSafeMobileScale(scale);
  const cv = document.createElement('canvas');
  cv.width = Math.round(W * actualScale);
  cv.height = Math.round(H * actualScale);
  const ctx = cv.getContext('2d')!;
  ctx.scale(actualScale, actualScale);
  return { cv, ctx, actualScale };
}

/**
 * Memory-Safe JPEG 92% Finalizer (v92.0):
 * ~220-380 KB per HD card instead of 4-8 MB uncompressed PNG!
 * 15x lower RAM & bridge pressure -> eliminates Android crash/disconnect on share!
 */
function finalizeCanvasCard(cv: HTMLCanvasElement, baseFilename: string, title: string, W: number, H: number): RenderedReportCard {
  const safeName = baseFilename.replace(/\.(png|jpe?g)$/i, '') + '.jpg';
  const dataUrl = cv.toDataURL('image/jpeg', 0.92);
  const b64Data = dataUrl.split(',')[1] || '';
  cv.width = 0;
  cv.height = 0;
  return { filename: safeName, title, mime: 'image/jpeg', dataUrl, b64Data, W, H };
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
  const pal = getReportPalette();
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, pal.bgA);
  bg.addColorStop(0.55, pal.bgB);
  bg.addColorStop(1, pal.bgC);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.globalAlpha = pal.isLight ? 0.08 : 0.14;
  ctx.fillStyle = accentA;
  ctx.beginPath();
  ctx.arc(W - 110, 120, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = accentB;
  ctx.beginPath();
  ctx.arc(120, H - 140, 200, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = pal.frameBg;
  ctx.strokeStyle = pal.isLight ? 'rgba(180, 114, 42, 0.36)' : accentA;
  ctx.lineWidth = 3;
  roundRect(ctx, 34, 34, W - 68, H - 68, 32);
  ctx.fill();
  ctx.stroke();

  const hdrGrad = ctx.createLinearGradient(54, 54, W - 54, 210);
  hdrGrad.addColorStop(0, pal.isLight ? '#8B3F0C' : accentA);
  hdrGrad.addColorStop(1, pal.isLight ? '#C96A1B' : accentB);
  ctx.fillStyle = hdrGrad;
  roundRect(ctx, 54, 54, W - 108, 166, 24);
  ctx.fill();

  // Signature emerald accent line under header (matching flagship UI!)
  ctx.fillStyle = '#16A34A';
  roundRect(ctx, 74, 214, W - 148, 6, 3);
  ctx.fill();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  roundRect(ctx, W / 2 - 240, 70, 480, 36, 18);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 18px Cairo, sans-serif';
  ctx.fillText((appState.settings.schoolName || 'مدرسة التوحيد') + '  •  ' + badgeText, W / 2, 88, 450);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 34px Amiri, Cairo, serif';
  ctx.fillText(headingText.slice(0, 42), W / 2, 142, W - 150);

  ctx.fillStyle = 'rgba(255,250,242,0.94)';
  ctx.font = '700 20px Cairo, sans-serif';
  ctx.fillText(subText.slice(0, 68), W / 2, 186, W - 150);

  ctx.strokeStyle = pal.footerLine;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(64, H - 104);
  ctx.lineTo(W - 64, H - 104);
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = pal.muted;
  ctx.font = '700 18px Cairo, sans-serif';
  ctx.fillText(formatDualDate(), W - 68, H - 68);

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.footerSign;
  ctx.font = '700 24px Amiri, Cairo, serif';
  ctx.fillText(appState.settings.signature || 'المعلم المشرف', 68, H - 68);
}

function drawKpiRow(
  ctx: CanvasRenderingContext2D,
  y: number,
  W: number,
  kpis: Array<{ label: string; value: string; color: string }>
): void {
  if (!kpis.length) return;
  const padX = 56;
  const gap = 16;
  const n = kpis.length;
  const boxW = Math.floor((W - padX * 2 - gap * (n - 1)) / n);
  const boxH = 108;

  kpis.forEach((k, idx) => {
    const x = W - padX - boxW - idx * (boxW + gap);
    const pal = getReportPalette();
    ctx.fillStyle = pal.cardBg;
    ctx.strokeStyle = pal.cardBorder;
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, boxW, boxH, 20);
    ctx.fill();
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pal.isLight ? (k.color === '#FDE68A' || k.color === '#F5C451' ? '#B45309' : (k.color === '#34D399' ? '#15803D' : (k.color === '#38BDF8' ? '#1D4ED8' : (k.color === '#FB7185' ? '#BE123C' : '#7C3AED')))) : k.color;
    ctx.font = '900 32px Cairo, sans-serif';
    ctx.fillText(k.value, x + boxW / 2, y + 42, boxW - 16);

    ctx.fillStyle = pal.muted;
    ctx.font = '700 16px Cairo, sans-serif';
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
  const palT = getReportPalette();
  ctx.fillStyle = palT.cardBg;
  ctx.strokeStyle = palT.cardBorder;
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
    ctx.fillStyle = palT.ink;
    ctx.font = '800 17px Cairo, sans-serif';
    ctx.fillText(t.lbl, W - padX - 20, ry);

    const barX = padX + 110;
    const barW = boxW - 310;
    ctx.fillStyle = palT.isLight ? 'rgba(180,114,42,0.14)' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, barX, ry - 9, barW, 18, 9);
    ctx.fill();
    if (pct > 0) {
      ctx.fillStyle = t.col;
      const fillW = Math.max(16, Math.round((barW * pct) / 100));
      roundRect(ctx, barX + barW - fillW, ry - 9, fillW, 18, 9);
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

function maskStudentLabel(name: string, idx: number, privacyMask?: boolean): string {
  if (!privacyMask) return name;
  return 'طالب #' + (idx + 1);
}

function getStudentAttendanceStats(studentName: string): { present: number; absent: number; merits: number } {
  const norm = normAr(studentName);
  let present = 0, absent = 0, merits = 0;
  (appState.attendance || []).forEach((rec) => {
    if (rec.present?.some((x) => normAr(x) === norm)) present++;
    if (rec.absent?.some((x) => normAr(x) === norm)) absent++;
    Object.entries(rec.merits || {}).forEach(([k, v]) => {
      if (normAr(k) === norm) merits += Number(v) || 0;
    });
  });
  return { present, absent, merits };
}

/**
 * 1. INDIVIDUAL STUDENT PROGRESS HD CARD (Curve 1->2->3->4 + Class Average Reference + Table + Advice)
 */
export async function renderStudentProgressReportCard(studentName: string, serialNo?: number, opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = opts.ratio === '1:1' ? 1080 : 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale);
  const norm = normAr(studentName);
  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');
  const rankIdx = allDir.findIndex((x) => x.norm === norm);
  const dirEntry = rankIdx >= 0 ? allDir[rankIdx] : null;
  const histDesc = (appState.results || []).filter((r) => normAr(r.studentName) === norm);
  const histChrono = histDesc.slice().reverse();
  const pcts = histChrono.map((r) => Math.max(0, Math.min(100, Math.round(Number(r.percentage) || 0))));
  const avg = pcts.length ? Math.round(pcts.reduce((s, v) => s + v, 0) / pcts.length) : 0;
  const best = pcts.length ? Math.max(...pcts) : 0;
  const classAvg = allDir.length ? Math.round(allDir.reduce((s, x) => s + x.avgPct, 0) / allDir.length) : 0;
  const trend = computeStudentTrend(studentName, appState.results);
  const att = getStudentAttendanceStats(studentName);

  const lvMeta = getActiveLevelMeta().find((m) => m.id === (dirEntry?.levelId || 'L2'));
  const badgePrefix = serialNo ? ('تقرير طالب #' + serialNo) : 'بطاقة مسار تطور الطالب';
  drawReportShell(
    ctx, W, H, badgePrefix,
    opts.privacyMask ? ('طالب #' + (serialNo || (rankIdx >= 0 ? rankIdx + 1 : 1))) : studentName,
    (lvMeta ? lvMeta.label : 'طالب مدرسة التوحيد') + '  •  ' + resolveGradeLabel(avg) + '  •  الاتجاه: ' + trend.symbol + ' ' + trend.label,
    '#0284C7', '#1D4ED8'
  );

  drawKpiRow(ctx, 242, W, [
    { label: 'المعدل التراكمي', value: avg + '%', color: avg >= 85 ? '#34D399' : (avg >= 60 ? '#F5C451' : '#FB7185') },
    { label: 'الترتيب العام', value: rankIdx >= 0 ? ('#' + (rankIdx + 1)) : '—', color: '#FDE68A' },
    { label: 'الاختبارات / متوسط الصف', value: histChrono.length + ' • ' + classAvg + '%', color: '#38BDF8' },
    { label: 'أعلى درجة / النجوم', value: best + '% • ' + att.merits + '⭐', color: '#C084FC' }
  ]);

  const chX = 56, chY = 372, chW = W - 112, chH = H === 1080 ? 290 : 340;
  ctx.fillStyle = getReportPalette().cardBg;
  ctx.strokeStyle = 'rgba(56,189,248,0.28)';
  ctx.lineWidth = 2;
  roundRect(ctx, chX, chY, chW, chH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = getReportPalette().ink;
  ctx.font = '900 21px Cairo, sans-serif';
  ctx.fillText('📈 منحنى تطور الأداء عبر الاختبارات (والخط المتقطّع = متوسط الصف ' + classAvg + '%)', chX + chW - 24, chY + 34);

  const plotPts = histChrono.slice(-8);
  const gx1 = chX + 68, gx2 = chX + chW - 68, gy1 = chY + 74, gy2 = chY + chH - 54;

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

  // Class average dashed benchmark line
  if (classAvg > 0) {
    const avgY = gy2 - (classAvg / 100) * (gy2 - gy1);
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = 'rgba(245, 196, 81, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx1, avgY);
    ctx.lineTo(gx2, avgY);
    ctx.stroke();
    ctx.restore();
  }

  if (plotPts.length > 0) {
    const coords = plotPts.map((item, i) => {
      const x = plotPts.length === 1 ? (gx1 + gx2) / 2 : gx1 + (i * (gx2 - gx1)) / (plotPts.length - 1);
      const pct = Math.max(0, Math.min(100, Number(item.percentage) || 0));
      const y = gy2 - (pct / 100) * (gy2 - gy1);
      return { x, y, pct, label: 'ت ' + (i + 1) };
    });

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
      ctx.fillStyle = getReportPalette().ink;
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

  const tblY = chY + chH + 20;
  const maxRecent = H === 1080 ? 4 : 6;
  const tblH = H === 1080 ? 220 : 366;
  ctx.fillStyle = getReportPalette().cardBg;
  ctx.strokeStyle = getReportPalette().cardBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, tblY, W - 112, tblH, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = getReportPalette().isLight ? '#9A4A0F' : '#FDE68A';
  ctx.font = '900 20px Cairo, sans-serif';
  ctx.fillText('📋 سجل آخر الاختبارات التفصيلي', W - 82, tblY + 32);

  histDesc.slice(0, maxRecent).forEach((r, idx) => {
    const ry = tblY + 72 + idx * (H === 1080 ? 38 : 46);
    ctx.fillStyle = idx % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'transparent';
    roundRect(ctx, 72, ry - 16, W - 144, H === 1080 ? 32 : 38, 10);
    ctx.fill();

    const pct = Math.round(Number(r.percentage) || 0);
    ctx.textAlign = 'right';
    ctx.fillStyle = getReportPalette().ink;
    ctx.font = '700 17px Cairo, sans-serif';
    ctx.fillText((idx + 1) + '. ' + String(r.examTitle || 'اختبار').slice(0, 36), W - 88, ry);

    ctx.textAlign = 'left';
    ctx.fillStyle = pct >= 85 ? '#34D399' : (pct >= 60 ? '#F5C451' : '#FB7185');
    ctx.font = '900 18px Cairo, sans-serif';
    ctx.fillText(pct + '%  (' + r.score + '/' + r.totalPoints + ')', 88, ry);
  });

  const sumY = tblY + tblH + 16;
  const sumH = Math.max(76, H - 122 - sumY);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, sumY, W - 112, sumH, 20);
  ctx.fill();
  ctx.stroke();

  const advice =
    avg >= 90 ? 'أداء متفوّق وثابت؛ نوصي بالمحافظة على هذا الإتقان والتميّز.'
    : avg >= 75 ? 'أداء جيد جداً ومبشّر؛ مراجعة الأخطاء القليلة ترفع المعدل للامتياز.'
    : avg >= 60 ? 'مستوى مقبول قابل للقفز السريع مع مراجعة منتظمة قبل كل اختبار.'
    : 'يحتاج الطالب متابعةً فرديةً ومراجعةً هادئة لأساسيات الدروس السابقة.';

  ctx.textAlign = 'right';
  ctx.fillStyle = getReportPalette().green;
  ctx.font = '800 17px Cairo, sans-serif';
  ctx.fillText('الحضور: ' + att.present + ' يوم • الغياب: ' + att.absent + ' • النجوم: ' + att.merits + ' ⭐', W - 82, sumY + 28);
  ctx.fillStyle = getReportPalette().ink;
  ctx.font = '700 17px Cairo, sans-serif';
  ctx.fillText((opts.customNote && opts.customNote.trim()) ? opts.customNote.trim().slice(0, 88) : advice, W - 82, sumY + 58, W - 164);

  const prefix = serialNo ? (String(serialNo).padStart(2, '0') + '_') : '';
  return finalizeCanvasCard(cv, prefix + 'تطور_' + cleanFileSlug(studentName), 'تقرير تطور الطالب: ' + studentName, W, H);
}

/**
 * 1B. FULL STUDENT EXECUTIVE DOSSIER CARD (Everything about ONE Student: Level Rank, Benchmark, Strengths/Weaknesses, Attendance, Mistakes Count, Notes!)
 */

function drawSubjectRadarCanvas(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  axes: Array<{ label: string; studentPct: number; classPct: number }>
): void {
  const n = axes.length;
  if (n < 3) return;
  const pal = getReportPalette();
  ctx.save();
  // Concentric polygon webs (25%, 50%, 75%, 100%)
  [0.25, 0.5, 0.75, 1].forEach((lvl) => {
    ctx.strokeStyle = pal.gridLine;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
      const x = cx + Math.cos(ang) * radius * lvl;
      const y = cy + Math.sin(ang) * radius * lvl;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  });

  // Spokes + axis labels
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
    ctx.strokeStyle = pal.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius);
    ctx.stroke();

    const lx = cx + Math.cos(ang) * (radius + 24);
    const ly = cy + Math.sin(ang) * (radius + 20);
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pal.muted;
    ctx.font = '800 13px Cairo, sans-serif';
    ctx.fillText(axes[i].label.slice(0, 14), lx, ly, 120);
  }

  // Class average polygon (dashed amber)
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = pal.amber;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
    const r = radius * (Math.max(5, Math.min(100, axes[i].classPct)) / 100);
    const x = cx + Math.cos(ang) * r;
    const y = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);

  // Student polygon (solid filled blue/green)
  ctx.fillStyle = pal.isLight ? 'rgba(22, 163, 74, 0.22)' : 'rgba(56, 189, 248, 0.26)';
  ctx.strokeStyle = pal.isLight ? '#15803D' : '#38BDF8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
    const r = radius * (Math.max(5, Math.min(100, axes[i].studentPct)) / 100);
    const x = cx + Math.cos(ang) * r;
    const y = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export async function renderStudentFullDossierCard(studentName: string, opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = opts.ratio === '1:1' ? 1080 : 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale);
  const norm = normAr(studentName);
  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');
  const globalRank = allDir.findIndex((s) => s.norm === norm);
  const row = globalRank >= 0 ? allDir[globalRank] : null;
  const lvId: LevelId = (row?.levelId || 'L2') as LevelId;
  const lvDir = allDir.filter((s) => s.levelId === lvId);
  const lvRank = lvDir.findIndex((s) => s.norm === norm);
  const lvAvg = lvDir.length ? Math.round(lvDir.reduce((s, x) => s + x.avgPct, 0) / lvDir.length) : 0;
  const hist = appState.results.filter((r) => normAr(r.studentName) === norm);
  const sortedByPct = hist.slice().sort((a, b) => (Number(b.percentage) || 0) - (Number(a.percentage) || 0));
  const bestExam = sortedByPct[0];
  const worstExam = sortedByPct[sortedByPct.length - 1];
  const att = getStudentAttendanceStats(studentName);
  const prof = appState.studentProfiles[norm] || {};
  const trend = computeStudentTrend(studentName, appState.results);
  const lvLabel = getActiveLevelMeta().find((m) => m.id === lvId)?.label || lvId;

  let wrongTotal = 0;
  let totalQAns = 0;
  hist.forEach((r) => {
    (r.review || []).forEach((it) => {
      totalQAns++;
      if (!it.isCorrect) wrongTotal++;
    });
  });
  const accPct = totalQAns > 0 ? Math.round(((totalQAns - wrongTotal) / totalQAns) * 100) : (row?.avgPct || 0);
  const avg = row?.avgPct || 0;
  const diffFromLv = avg - lvAvg;

  drawReportShell(
    ctx, W, H, 'الملف التفصيلي الشامل للطالب',
    opts.privacyMask ? ('طالب #' + (globalRank >= 0 ? globalRank + 1 : 1)) : studentName,
    lvLabel + '  •  الترتيب العام #' + (globalRank >= 0 ? globalRank + 1 : '—') + '  •  ترتيب المستوى #' + (lvRank >= 0 ? lvRank + 1 : '—'),
    '#0F766E', '#0284C7'
  );

  drawKpiRow(ctx, 242, W, [
    { label: 'المعدل التراكمي', value: avg + '%', color: avg >= 85 ? '#34D399' : (avg >= 60 ? '#F5C451' : '#FB7185') },
    { label: 'الفرق عن متوسط المستوى', value: (diffFromLv >= 0 ? '+' : '') + diffFromLv + '%', color: diffFromLv >= 0 ? '#34D399' : '#FB7185' },
    { label: 'دقة الإجابات', value: accPct + '%', color: '#38BDF8' },
    { label: 'الاتجاه / النجوم', value: trend.symbol + ' • ' + att.merits + '⭐', color: '#FDE68A' }
  ]);

  // Benchmark Visual Bar (Student vs Level Avg)
  const bmY = 374;
  ctx.fillStyle = getReportPalette().cardBg;
  ctx.strokeStyle = 'rgba(56,189,248,0.28)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, bmY, W - 112, 178, 22);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = getReportPalette().ink;
  ctx.font = '900 20px Cairo, sans-serif';
  ctx.fillText('⚖️ موقع الطالب مقارنةً بمتوسط ' + lvLabel, W - 82, bmY + 34);

  const drawBar = (lbl: string, val: number, col: string, ry: number) => {
    ctx.textAlign = 'right';
    ctx.fillStyle = getReportPalette().ink;
    ctx.font = '800 18px Cairo, sans-serif';
    ctx.fillText(lbl, W - 82, ry);
    const bx = 170, bw = W - 430;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, bx, ry - 11, bw, 22, 11);
    ctx.fill();
    if (val > 0) {
      ctx.fillStyle = col;
      const fw = Math.max(20, Math.round((bw * Math.min(100, val)) / 100));
      roundRect(ctx, bx + bw - fw, ry - 11, fw, 22, 11);
      ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = col;
    ctx.font = '900 20px Cairo, sans-serif';
    ctx.fillText(val + '%', 82, ry);
  };
  const radarAxes: Array<{ label: string; studentPct: number; classPct: number }> = [];
  const examById = new Map(appState.exams.map((e) => [e.examId, e]));
  const subjMap = new Map<string, { sSum: number; sCnt: number; cSum: number; cCnt: number }>();
  hist.forEach((h) => {
    const exObj = examById.get(h.examId);
    const key = (exObj?.subject && exObj.subject !== 'عام' ? exObj.subject : (h.examTitle || 'اختبار')).slice(0, 16);
    const cur = subjMap.get(key) || { sSum: 0, sCnt: 0, cSum: 0, cCnt: 0 };
    cur.sSum += Number(h.percentage) || 0;
    cur.sCnt += 1;
    subjMap.set(key, cur);
  });
  if (subjMap.size >= 3) {
    subjMap.forEach((v, k) => {
      const peers = appState.results.filter((r) => {
        const eo = examById.get(r.examId);
        const rk = (eo?.subject && eo.subject !== 'عام' ? eo.subject : (r.examTitle || 'اختبار')).slice(0, 16);
        return rk === k;
      });
      const cAvg = peers.length ? Math.round(peers.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / peers.length) : lvAvg;
      radarAxes.push({ label: k, studentPct: Math.round(v.sSum / Math.max(1, v.sCnt)), classPct: cAvg });
    });
  }
  if (radarAxes.length >= 3) {
    drawSubjectRadarCanvas(ctx, 210, bmY + 96, 56, radarAxes.slice(0, 5));
    // Compact benchmark bars on right side of the box
    const drawHalfBar = (lbl: string, val: number, col: string, ry: number) => {
      ctx.textAlign = 'right';
      ctx.fillStyle = getReportPalette().ink;
      ctx.font = '800 17px Cairo, sans-serif';
      ctx.fillText(lbl + ': ' + val + '%', W - 82, ry);
      const bx = 390, bw = W - 472;
      ctx.fillStyle = getReportPalette().isLight ? 'rgba(180,114,42,0.14)' : 'rgba(255,255,255,0.08)';
      roundRect(ctx, bx, ry + 14, bw, 14, 7);
      ctx.fill();
      if (val > 0) {
        ctx.fillStyle = col;
        const fw = Math.max(14, Math.round((bw * Math.min(100, val)) / 100));
        roundRect(ctx, bx + bw - fw, ry + 14, fw, 14, 7);
        ctx.fill();
      }
    };
    drawHalfBar('معدل الطالب', avg, '#16A34A', bmY + 72);
    drawHalfBar('متوسط المستوى', lvAvg, '#D97706', bmY + 124);
  } else {
    drawBar('معدل الطالب', avg, '#38BDF8', bmY + 88);
    drawBar('متوسط المستوى', lvAvg, '#F5C451', bmY + 138);
  }

  // Detailed Diagnosis Grid (Strengths, Weaknesses, Attendance, Integrity, Teacher Notes)
  const diagY = 574;
  const diagItems: Array<{ icon: string; title: string; detail: string; col: string }> = [
    {
      icon: '💪',
      title: 'أقوى أداء (نقطة القوة)',
      detail: bestExam ? (bestExam.examTitle.slice(0, 38) + ' — ' + Math.round(bestExam.percentage) + '% (' + bestExam.score + '/' + bestExam.totalPoints + ')') : 'لا توجد اختبارات بعد',
      col: '#34D399'
    },
    {
      icon: '🎯',
      title: 'أضعف أداء (نقطة تحتاج مراجعة)',
      detail: worstExam ? (worstExam.examTitle.slice(0, 38) + ' — ' + Math.round(worstExam.percentage) + '% (' + worstExam.score + '/' + worstExam.totalPoints + ')') : 'لا توجد اختبارات بعد',
      col: '#FB7185'
    },
    {
      icon: '📅',
      title: 'الحضور والانضباط والنجوم',
      detail: 'الحضور: ' + att.present + ' يوم  •  الغياب: ' + att.absent + ' يوم  •  نجوم التميّز: ' + att.merits + ' ⭐  •  المخالفات: ' + (row?.totalViolations || 0),
      col: '#F5C451'
    },
    {
      icon: '📝',
      title: 'تحليل الأخطاء وسرعة الإجابة',
      detail: 'إجمالي الأسئلة المجابة: ' + totalQAns + '  •  الأخطاء المسجّلة: ' + wrongTotal + '  •  متوسط زمن الورقة: ' + Math.round((row?.avgTimeSec || 0) / 60) + ' دقيقة',
      col: '#38BDF8'
    },
    {
      icon: '👨‍🏫',
      title: 'ملاحظة المعلم وولي الأمر',
      detail: (opts.customNote && opts.customNote.trim()) || prof.note || (avg >= 85 ? 'طالب متميّز ومنضبط؛ نشكر متابعة الأسرة الكريمة.' : 'يُنصح بمراجعة الدروس السابقة وتخصيص وقت تدريب منزلي.'),
      col: '#C084FC'
    }
  ];

  const rowStep = H === 1080 ? 78 : 114;
  diagItems.forEach((d, idx) => {
    const ry = diagY + idx * rowStep;
    if (ry + rowStep - 12 > H - 115) return;
    ctx.fillStyle = getReportPalette().cardBg;
    ctx.strokeStyle = getReportPalette().cardBorder;
    ctx.lineWidth = 1.5;
    roundRect(ctx, 56, ry, W - 112, rowStep - 14, 18);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'right';
    ctx.fillStyle = d.col;
    ctx.font = '900 19px Cairo, sans-serif';
    ctx.fillText(d.icon + '  ' + d.title, W - 82, ry + 28);
    ctx.fillStyle = getReportPalette().ink;
    ctx.font = '700 17px Cairo, sans-serif';
    ctx.fillText(d.detail.slice(0, 74), W - 82, ry + (H === 1080 ? 52 : 66), W - 164);
  });

  return finalizeCanvasCard(cv, 'ملف_شامل_' + cleanFileSlug(studentName), 'الملف التفصيلي الشامل: ' + studentName, W, H);
}

/**
 * 1C. STUDENT REPEATED MISTAKES REVIEW CARD (Aggregates Wrong Questions Across ALL Student Exams!)
 */
export async function renderStudentMistakesSummaryCard(studentName: string, opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = opts.ratio === '1:1' ? 1080 : 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale);
  const norm = normAr(studentName);
  const hist = appState.results.filter((r) => normAr(r.studentName) === norm);

  const mistakes: Array<{ q: string; yours: string; right: string; exam: string }> = [];
  hist.forEach((r) => {
    (r.review || []).forEach((it) => {
      if (!it.isCorrect) {
        mistakes.push({
          q: String(it.text || 'سؤال').trim(),
          yours: String(it.studentAnswer || 'بلا إجابة').trim(),
          right: String(it.correctAnswer || '—').trim(),
          exam: String(r.examTitle || '').trim()
        });
      }
    });
  });

  drawReportShell(
    ctx, W, H, 'خطة مراجعة الأخطاء المركّزة',
    opts.privacyMask ? 'بطاقة مراجعة الأخطاء' : ('أخطاء الطالب: ' + studentName),
    'إجمالي الأخطاء المرصودة عبر ' + hist.length + ' اختبار: ' + mistakes.length + ' نقطة للمراجعة',
    '#E11D48', '#9F1239'
  );

  const boxY = 248, boxH = H - 376;
  ctx.fillStyle = getReportPalette().cardBg;
  ctx.strokeStyle = 'rgba(244,63,94,0.28)';
  ctx.lineWidth = 2;
  roundRect(ctx, 56, boxY, W - 112, boxH, 24);
  ctx.fill();
  ctx.stroke();

  if (!mistakes.length) {
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#34D399';
    ctx.font = '900 28px Cairo, sans-serif';
    ctx.fillText('🎉 ما شاء الله! لا توجد أخطاء مسجّلة لهذا الطالب!', W / 2, boxY + boxH / 2);
  } else {
    const maxItems = H === 1080 ? 5 : 7;
    const step = Math.floor((boxH - 40) / maxItems);
    mistakes.slice(0, maxItems).forEach((m, i) => {
      const ry = boxY + 22 + i * step;
      ctx.fillStyle = getReportPalette().cardBg;
      roundRect(ctx, 74, ry, W - 148, step - 12, 16);
      ctx.fill();

      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = getReportPalette().ink;
      ctx.font = '900 18px Cairo, sans-serif';
      ctx.fillText((i + 1) + '. ' + m.q.slice(0, 66), W - 92, ry + 26, W - 184);

      ctx.fillStyle = '#FDA4AF';
      ctx.font = '700 15px Cairo, sans-serif';
      ctx.fillText('✗ إجابته: ' + m.yours.slice(0, 34) + '   •   (' + m.exam.slice(0, 22) + ')', W - 92, ry + 58, W - 184);

      ctx.fillStyle = '#34D399';
      ctx.font = '800 16px Cairo, sans-serif';
      ctx.fillText('✓ الإجابة الصحيحة: ' + m.right.slice(0, 56), W - 92, ry + 86, W - 184);
    });
  }

  return finalizeCanvasCard(cv, 'أخطاء_' + cleanFileSlug(studentName), 'سجل أخطاء ومراجعة: ' + studentName, W, H);
}

/**
 * 2. STANDALONE PER-LEVEL DETAILED REPORT CARD (L1 alone / L2 alone / L3 alone)
 */
export async function renderLevelStandaloneReportCard(levelId: LevelId, opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = opts.ratio === '1:1' ? 1080 : 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale);
  const meta = getActiveLevelMeta().find((m) => m.id === levelId) || { id: levelId, label: levelId, ageRange: '' };
  const dir = buildCumulativeDirectory(appState.results, 'avg', '').filter((s) => s.levelId === levelId);
  const normSet = new Set(dir.map((s) => s.norm));
  const levelResults = appState.results.filter((r) => normSet.has(normAr(r.studentName)) || r.levelId === levelId);
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const avg = dir.length ? Math.round(dir.reduce((s, x) => s + x.avgPct, 0) / dir.length) : 0;
  const passRate = dir.length ? Math.round((dir.filter((x) => x.avgPct >= passMark).length / dir.length) * 100) : 0;
  const top85 = dir.filter((x) => x.avgPct >= 85).length;
  const lowCnt = dir.filter((x) => x.avgPct < passMark).length;

  const pal = levelId === 'L1' ? ['#059669', '#0F766E'] : (levelId === 'L2' ? ['#0284C7', '#1D4ED8'] : ['#B45309', '#92400E']);
  drawReportShell(
    ctx, W, H, 'تقرير مستوى تفصيلي (' + levelId + ')',
    meta.label,
    (meta.ageRange ? (meta.ageRange + '  •  ') : '') + dir.length + ' طالب  •  متابعة عاجلة: ' + lowCnt,
    pal[0], pal[1]
  );

  drawKpiRow(ctx, 242, W, [
    { label: 'عدد الطلاب', value: String(dir.length), color: '#38BDF8' },
    { label: 'متوسط المستوى', value: avg + '%', color: '#F5C451' },
    { label: 'نسبة النجاح', value: passRate + '%', color: '#34D399' },
    { label: 'متفوّق / متابعة', value: top85 + ' / ' + lowCnt, color: '#C084FC' }
  ]);

  drawTierBars(ctx, 372, W, levelResults);

  const listY = 574;
  const listH = H - 126 - listY;
  ctx.fillStyle = getReportPalette().cardBg;
  ctx.strokeStyle = getReportPalette().cardBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, listY, W - 112, listH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = getReportPalette().isLight ? '#9A4A0F' : '#FDE68A';
  ctx.font = '900 22px Cairo, sans-serif';
  const maxShow = H === 1080 ? 6 : 10;
  ctx.fillText('🏆 ترتيب طلاب ' + meta.label + ' (أعلى ' + Math.min(maxShow, dir.length) + ' طلاب)', W - 82, listY + 34);

  const medals = ['🥇', '🥈', '🥉'];
  const shown = dir.slice(0, maxShow);
  if (!shown.length) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 22px Cairo, sans-serif';
    ctx.fillText('لا توجد نتائج مسجّلة لهذا المستوى بعد.', W / 2, listY + listH / 2);
  } else {
    shown.forEach((s, idx) => {
      const ry = listY + 82 + idx * 54;
      if (ry > listY + listH - 22) return;
      ctx.fillStyle = idx < 3 ? 'rgba(245,196,81,0.10)' : (idx % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'transparent');
      roundRect(ctx, 72, ry - 20, W - 144, 44, 12);
      ctx.fill();

      const tr = computeStudentTrend(s.displayName, appState.results);
      ctx.textAlign = 'right';
      ctx.fillStyle = getReportPalette().ink;
      ctx.font = (idx < 3 ? '900' : '700') + ' 19px Cairo, sans-serif';
      const rk = idx < 3 ? medals[idx] : ((idx + 1) + '.');
      ctx.fillText(rk + '  ' + maskStudentLabel(s.displayName, idx, opts.privacyMask).slice(0, 32), W - 88, ry);

      ctx.textAlign = 'left';
      ctx.fillStyle = s.avgPct >= 85 ? '#34D399' : (s.avgPct >= passMark ? '#F5C451' : '#FB7185');
      ctx.font = '900 20px Cairo, sans-serif';
      const trTxt = tr.direction === 'single' ? '' : ('  ' + tr.symbol);
      ctx.fillText(s.avgPct + '% (' + s.examCount + ' اختبارات)' + trTxt, 88, ry);
    });
  }

  return finalizeCanvasCard(cv, 'تقرير_مستوى_' + levelId, 'تقرير ' + meta.label, W, H);
}

/**
 * 3. LEVELS COMPARISON EXECUTIVE HD CARD (L1 vs L2 vs L3)
 */
export async function renderLevelsComparisonReportCard(opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale);
  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');
  const stats = computeLevelComparisonStats(appState.results);
  const topByLevel: Record<LevelId, number> = { L1: 0, L2: 0, L3: 0 };
  allDir.forEach((s) => {
    if (s.avgPct >= 85) topByLevel[s.levelId] = (topByLevel[s.levelId] || 0) + 1;
  });
  const totalStu = stats.reduce((s, x) => s + x.uniqueStudents, 0);
  const bestLv = stats.slice().sort((a, b) => b.avgPct - a.avgPct)[0];

  drawReportShell(
    ctx, W, H, 'مقارنة المستويات الثلاثة',
    'التقرير المقارن الشامل بين المستويات',
    'إجمالي الطلاب: ' + totalStu + '  •  الأعلى أداءً: ' + (bestLv && bestLv.uniqueStudents > 0 ? (bestLv.label + ' (' + bestLv.avgPct + '%)') : '—'),
    '#7C3AED', '#2563EB'
  );

  const colors = ['#10B981', '#38BDF8', '#F5C451'];
  stats.forEach((st, idx) => {
    const cy = 250 + idx * 250;
    ctx.fillStyle = getReportPalette().cardBg;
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

    const subY = cy + 150;
    const subItems = [
      { l: 'عدد الطلاب', v: String(st.uniqueStudents) },
      { l: 'نسبة النجاح', v: st.passRate + '%' },
      { l: 'المتفوّقون 85%+', v: String(topByLevel[st.levelId] || 0) }
    ];
    subItems.forEach((it, j) => {
      const sx = W - 180 - j * 310;
      ctx.textAlign = 'center';
      ctx.fillStyle = getReportPalette().ink;
      ctx.font = '900 26px Cairo, sans-serif';
      ctx.fillText(it.v, sx, subY);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '700 17px Cairo, sans-serif';
      ctx.fillText(it.l, sx, subY + 34);
    });
  });

  drawTierBars(ctx, 1020, W, appState.results);
  return finalizeCanvasCard(cv, 'مقارنة_المستويات_الثلاثة', 'تقرير مقارنة المستويات الثلاثة', W, H);
}

/**
 * 4. FULL SINGLE-EXAM EXECUTIVE REPORT HD CARD
 */
export async function renderExamFullReportCard(examId: string, opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale);
  const ex = appState.exams.find((e) => e.examId === examId);
  const list = appState.results.filter((r) => !examId || r.examId === examId);
  const sorted = list.slice().sort((a, b) => (Number(b.percentage) || 0) - (Number(a.percentage) || 0));
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const avg = list.length ? Math.round(list.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / list.length) : 0;
  const passPct = list.length ? Math.round((list.filter((r) => (Number(r.percentage) || 0) >= passMark).length / list.length) * 100) : 0;
  const cleanPct = list.length ? Math.round((list.filter((r) => (Number(r.violations) || 0) === 0).length / list.length) * 100) : 0;
  const titleStr = ex?.title || sorted[0]?.examTitle || 'تقرير جميع الاختبارات';

  drawReportShell(
    ctx, W, H, 'تقرير اختبار تفصيلي شامل',
    titleStr,
    (ex?.subject ? ('المادة: ' + ex.subject + '  •  ') : '') + 'المشاركون: ' + list.length + ' طالب',
    '#B45309', '#9A3412'
  );

  drawKpiRow(ctx, 242, W, [
    { label: 'المشاركون', value: String(list.length), color: '#38BDF8' },
    { label: 'متوسط العلامات', value: avg + '%', color: '#F5C451' },
    { label: 'نسبة النجاح', value: passPct + '%', color: '#34D399' },
    { label: 'النزاهة', value: cleanPct + '%', color: '#A78BFA' }
  ]);

  drawTierBars(ctx, 372, W, list);

  const boxY = 574;
  ctx.fillStyle = getReportPalette().cardBg;
  ctx.strokeStyle = getReportPalette().cardBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, boxY, W - 112, 460, 24);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = getReportPalette().isLight ? '#9A4A0F' : '#FDE68A';
  ctx.font = '900 22px Cairo, sans-serif';
  ctx.fillText('🥇 أوائل هذا الاختبار', W - 82, boxY + 34);

  const medals = ['🥇', '🥈', '🥉'];
  sorted.slice(0, 7).forEach((r, i) => {
    const ry = boxY + 82 + i * 52;
    ctx.fillStyle = i < 3 ? 'rgba(245,196,81,0.10)' : (i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'transparent');
    roundRect(ctx, 72, ry - 18, W - 144, 42, 10);
    ctx.fill();
    ctx.textAlign = 'right';
    ctx.fillStyle = getReportPalette().ink;
    ctx.font = (i < 3 ? '900' : '700') + ' 19px Cairo, sans-serif';
    ctx.fillText((i < 3 ? medals[i] : ((i + 1) + '.')) + '  ' + maskStudentLabel(String(r.studentName || ''), i, opts.privacyMask).slice(0, 34), W - 88, ry);
    ctx.textAlign = 'left';
    const pct = Math.round(Number(r.percentage) || 0);
    ctx.fillStyle = pct >= 85 ? '#34D399' : (pct >= passMark ? '#F5C451' : '#FB7185');
    ctx.font = '900 19px Cairo, sans-serif';
    ctx.fillText(pct + '% (' + r.score + '/' + r.totalPoints + ')', 88, ry);
  });

  // Top 2 Hardest Questions Pedagogical Analysis
  const psycho = computePsychometrics(list).slice().sort((a, b) => a.difficultyP - b.difficultyP);
  const noteY = 1054;
  ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
  ctx.strokeStyle = 'rgba(245, 196, 81, 0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, noteY, W - 112, 160, 20);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = getReportPalette().isLight ? '#9A4A0F' : '#FDE68A';
  ctx.font = '900 19px Cairo, sans-serif';
  ctx.fillText('🎯 أصعب الأسئلة للمراجعة الصفّية:', W - 82, noteY + 34);
  ctx.fillStyle = getReportPalette().ink;
  ctx.font = '700 17px Cairo, sans-serif';
  if (!psycho.length) {
    ctx.fillText('أداء متوازن ومستقر عبر جميع أسئلة الاختبار.', W - 82, noteY + 80, W - 164);
  } else {
    psycho.slice(0, 2).forEach((q, idx) => {
      ctx.fillText((idx + 1) + '. «' + q.text.slice(0, 50) + '» — إتقان ' + Math.round(q.difficultyP * 100) + '%', W - 82, noteY + 74 + idx * 42, W - 164);
    });
  }

  return finalizeCanvasCard(cv, 'تقرير_اختبار_' + cleanFileSlug(titleStr), 'تقرير اختبار: ' + titleStr, W, H);
}

/**
 * 4B. EXAM ABSENTEES REPORT CARD (Matches All Known Students/Rosters against Exam Participants!)
 */
export async function renderExamAbsenteesCard(examId: string, opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale);
  const ex = appState.exams.find((e) => e.examId === examId);
  const titleStr = ex?.title || 'الاختبار المحدّد';
  const participants = new Set(appState.results.filter((r) => r.examId === examId).map((r) => normAr(r.studentName)));

  const knownMap = new Map<string, string>();
  (appState.rosters || []).forEach((ros) => (ros.names || []).forEach((nm) => { const n = normAr(nm); if (n) knownMap.set(n, nm); }));
  buildCumulativeDirectory(appState.results, 'name', '').forEach((s) => { if (!knownMap.has(s.norm)) knownMap.set(s.norm, s.displayName); });

  const absentees = Array.from(knownMap.entries())
    .filter(([norm]) => !participants.has(norm))
    .map(([, display]) => display)
    .sort((a, b) => a.localeCompare(b, 'ar'));

  drawReportShell(
    ctx, W, H, 'تقرير المتغيّبين عن الاختبار',
    titleStr,
    'الممتحنون: ' + participants.size + '  •  المتغيّبون المرصودون: ' + absentees.length + ' طالب',
    '#DC2626', '#991B1B'
  );

  const boxY = 248, boxH = H - 376;
  ctx.fillStyle = getReportPalette().cardBg;
  ctx.strokeStyle = 'rgba(248,113,113,0.32)';
  ctx.lineWidth = 2;
  roundRect(ctx, 56, boxY, W - 112, boxH, 24);
  ctx.fill();
  ctx.stroke();

  if (!absentees.length) {
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#34D399';
    ctx.font = '900 26px Cairo, sans-serif';
    ctx.fillText('✅ رائع! جميع الطلاب المسجّلين قدّموا هذا الاختبار.', W / 2, boxY + boxH / 2);
  } else {
    const shown = absentees.slice(0, 24);
    const colW = (W - 156) / 2;
    shown.forEach((nm, i) => {
      const col = i < 12 ? 0 : 1;
      const rowIdx = i % 12;
      const rx = col === 0 ? (W - 82 - colW) : 74;
      const ry = boxY + 42 + rowIdx * 76;
      ctx.fillStyle = getReportPalette().cardBg;
      roundRect(ctx, rx, ry - 22, colW, 56, 12);
      ctx.fill();
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = getReportPalette().ink;
      ctx.font = '800 19px Cairo, sans-serif';
      ctx.fillText((i + 1) + '. ' + nm.slice(0, 24), rx + colW - 16, ry + 6);
    });
  }

  return finalizeCanvasCard(cv, 'متغيبو_' + cleanFileSlug(titleStr), 'المتغيّبون عن: ' + titleStr, W, H);
}

/**
 * 5. ALL-STUDENTS PAGINATED MULTI-CARD ALBUM (10 students per HD card -> Pages 1, 2, 3, 4...!)
 */
export async function renderAllStudentsAlbumCards(levelFilter: LevelId | 'all' = 'all', opts: ReportRenderOpts = {}): Promise<RenderedReportCard[]> {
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
    cards.push(await renderAllStudentsAlbumSinglePage(list, p, totalPages, pageSize, passMark, overallAvg, lvLabel, opts));
  }
  return cards;
}

async function renderAllStudentsAlbumSinglePage(
  list: ReturnType<typeof buildCumulativeDirectory>,
  p: number,
  totalPages: number,
  pageSize: number,
  passMark: number,
  overallAvg: number,
  lvLabel: string,
  opts: ReportRenderOpts = {}
): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale);
  const slice = list.slice(p * pageSize, (p + 1) * pageSize);

  drawReportShell(
    ctx, W, H,
    'كشف ' + lvLabel + ' • بطاقة ' + (p + 1) + ' من ' + totalPages,
    'التقرير التراكمي الشامل للطلاب',
    'الإجمالي: ' + list.length + ' طالب  •  المتوسط العام: ' + overallAvg + '%  •  صفحة ' + (p + 1) + '/' + totalPages,
    '#0F766E', '#064E3B'
  );

  const tblY = 248;
  ctx.fillStyle = getReportPalette().cardBg;
  ctx.strokeStyle = getReportPalette().cardBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, tblY, W - 112, 960, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  roundRect(ctx, 72, tblY + 18, W - 144, 52, 12);
  ctx.fill();
  ctx.direction = 'rtl';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = getReportPalette().isLight ? '#9A4A0F' : '#FDE68A';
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
    ctx.fillStyle = getReportPalette().ink;
    ctx.font = (globalRank < 3 ? '900' : '800') + ' 20px Cairo, sans-serif';
    const rk = globalRank < 3 ? medals[globalRank] : ((globalRank + 1) + '.');
    ctx.fillText(rk + '  ' + maskStudentLabel(s.displayName, globalRank, opts.privacyMask).slice(0, 30), W - 92, ry - 6);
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

  return finalizeCanvasCard(
    cv,
    'كشف_' + cleanFileSlug(lvLabel) + '_صفحة_' + (p + 1),
    'كشف ' + lvLabel + ' (' + (p + 1) + '/' + totalPages + ')',
    W, H
  );
}

/**
 * 6. COMPARE 2–4 STUDENTS SIDE-BY-SIDE HD CARD
 */
export async function renderStudentsComparisonCard(studentNames: string[], opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = opts.ratio === '1:1' ? 1080 : 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale);
  const picked = studentNames.slice(0, 4);
  const palette = ['#38BDF8', '#34D399', '#F5C451', '#C084FC'];

  drawReportShell(
    ctx, W, H, 'مقارنة طلاب جنباً إلى جنب',
    'مقارنة الأداء والتطور (' + picked.length + ' طلاب)',
    'مقارنة مباشرة للمعدلات ومنحنى التطور عبر الاختبارات',
    '#6366F1', '#1D4ED8'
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

  drawKpiRow(ctx, 240, W, series.map((s) => ({ label: s.name.slice(0, 14) + ' (' + s.count + ')', value: s.avg + '%', color: s.color })));

  const chX = 56, chY = 370, chW = W - 112, chH = H === 1080 ? 340 : 420;
  ctx.fillStyle = getReportPalette().cardBg;
  ctx.strokeStyle = 'rgba(99,102,241,0.34)';
  ctx.lineWidth = 2;
  roundRect(ctx, chX, chY, chW, chH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = getReportPalette().ink;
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

  const boxY = chY + chH + 22;
  const boxH = Math.max(140, H - 126 - boxY);
  ctx.fillStyle = getReportPalette().cardBg;
  ctx.strokeStyle = getReportPalette().cardBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, boxY, W - 112, boxH, 22);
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

  return finalizeCanvasCard(cv, 'مقارنة_' + picked.length + '_طلاب', 'مقارنة طلاب جنباً إلى جنب', W, H);
}

/**
 * 7. BEFORE vs AFTER EXAM COMPARISON HD CARD
 */
export async function renderBeforeAfterExamCard(examBeforeId: string, examAfterId: string, opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = opts.ratio === '1:1' ? 1080 : 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale);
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
    ctx, W, H, 'مقارنة قبلي ⇄ بعدي',
    'تقرير أثر الشرح والمراجعة بين اختبارَين',
    (exA?.title || 'الاختبار الأول').slice(0, 24) + '  ⇄  ' + (exB?.title || 'الاختبار الثاني').slice(0, 24),
    '#0D9488', '#0369A1'
  );

  drawKpiRow(ctx, 242, W, [
    { label: 'متوسط القبلي', value: avgA + '%', color: '#94A3B8' },
    { label: 'متوسط البعدي', value: avgB + '%', color: '#38BDF8' },
    { label: 'صافي التطوّر', value: (diffAvg >= 0 ? '+' : '') + diffAvg + '%', color: diffAvg >= 0 ? '#34D399' : '#FB7185' },
    { label: 'تغيّر النجاح', value: passA + '% → ' + passB + '%', color: '#F5C451' }
  ]);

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
  ctx.fillStyle = getReportPalette().cardBg;
  ctx.strokeStyle = getReportPalette().cardBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, boxY, W - 112, boxH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = getReportPalette().isLight ? '#9A4A0F' : '#FDE68A';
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
      ctx.fillStyle = getReportPalette().ink;
      ctx.font = '800 19px Cairo, sans-serif';
      ctx.fillText((idx + 1) + '. ' + maskStudentLabel(m.name, idx, opts.privacyMask).slice(0, 30), W - 88, ry);

      ctx.textAlign = 'left';
      ctx.fillStyle = m.delta >= 0 ? '#34D399' : '#FB7185';
      ctx.font = '900 19px Cairo, sans-serif';
      ctx.fillText(m.a + '% → ' + m.b + '%  (' + (m.delta >= 0 ? '+' : '') + m.delta + '%)', 88, ry);
    });
  }

  return finalizeCanvasCard(cv, 'مقارنة_قبلي_بعدي', 'مقارنة اختبار قبلي ⇄ بعدي', W, H);
}

/**
 * 8. MOST IMPROVED STUDENTS HONOR CARD
 */
export async function renderMostImprovedCard(opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = opts.ratio === '1:1' ? 1080 : 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale);
  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');

  const improvers = allDir
    .map((s) => {
      const tr = computeStudentTrend(s.displayName, appState.results);
      return { name: s.displayName, avg: s.avgPct, level: s.levelId, count: s.examCount, delta: tr.delta, trend: tr };
    })
    .filter((x) => x.count >= 2 && x.delta > 0)
    .sort((a, b) => (b.delta - a.delta) || (b.avg - a.avg));

  drawReportShell(
    ctx, W, H, 'لوحة شرف الأكثر تطوّراً',
    'نجوم التحسّن والقفزة الأكاديمية',
    'تشجيع الطلاب الذين حققوا أعلى قفزة بين آخر اختبارين (' + improvers.length + ' متطوّر)',
    '#059669', '#B45309'
  );

  const boxY = 248, boxH = H - 382;
  ctx.fillStyle = getReportPalette().cardBg;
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
      ctx.fillStyle = getReportPalette().ink;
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

  return finalizeCanvasCard(cv, 'لوحة_الأكثر_تطورا', 'لوحة شرف الأكثر تطوّراً وتحسّناً', W, H);
}

/**
 * 9. NEEDS ATTENTION & EARLY INTERVENTION REPORT CARD
 */
export async function renderNeedsAttentionReportCard(opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = opts.ratio === '1:1' ? 1080 : 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale);
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');
  const risks = detectAtRiskStudents(appState.results);
  const riskMap = new Map(risks.map((r) => [normAr(r.studentName), r]));

  const list = allDir
    .filter((s) => s.avgPct < passMark || riskMap.has(s.norm))
    .sort((a, b) => a.avgPct - b.avgPct);

  drawReportShell(
    ctx, W, H, 'قائمة المتابعة العاجلة والإنذار المبكر',
    'الطلاب المحتاجون للمراجعة والدعم (' + list.length + ')',
    'تحديد تلقائي لكل طالب دون ' + passMark + '% أو متراجع في آخر اختبار',
    '#E11D48', '#B45309'
  );

  const boxY = 248, boxH = H - 382;
  ctx.fillStyle = getReportPalette().cardBg;
  ctx.strokeStyle = 'rgba(251,113,133,0.34)';
  ctx.lineWidth = 2;
  roundRect(ctx, 56, boxY, W - 112, boxH, 26);
  ctx.fill();
  ctx.stroke();

  const maxRows = H === 1080 ? 8 : 11;
  if (!list.length) {
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#34D399';
    ctx.font = '900 24px Cairo, sans-serif';
    ctx.fillText('✅ ممتاز! جميع الطلاب فوق درجة النجاح وبأداء مستقر.', W / 2, boxY + boxH / 2);
  } else {
    list.slice(0, maxRows).forEach((s, idx) => {
      const ry = boxY + 58 + idx * 72;
      if (ry > boxY + boxH - 30) return;
      ctx.fillStyle = 'rgba(244,63,94,0.10)';
      roundRect(ctx, 74, ry - 26, W - 148, 56, 14);
      ctx.fill();

      const rk = riskMap.get(s.norm);
      const reason = rk
        ? ('تراجع من ' + rk.prevPct + '% إلى ' + rk.latestPct + '% (' + s.levelId + ')')
        : ('دون درجة النجاح (' + s.examCount + ' اختبارات • ' + s.levelId + ')');

      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = getReportPalette().ink;
      ctx.font = '800 20px Cairo, sans-serif';
      ctx.fillText((idx + 1) + '. ' + maskStudentLabel(s.displayName, idx, opts.privacyMask).slice(0, 30), W - 92, ry - 4);
      ctx.fillStyle = '#FDA4AF';
      ctx.font = '700 14px Cairo, sans-serif';
      ctx.fillText(reason, W - 92, ry + 19);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#FB7185';
      ctx.font = '900 24px Cairo, sans-serif';
      ctx.fillText(s.avgPct + '%', 92, ry + 4);
    });
  }

  return finalizeCanvasCard(cv, 'قائمة_المتابعة_العاجلة', 'تقرير قائمة المتابعة العاجلة', W, H);
}

/**
 * 10. ARABIC EXCEL-READY CSV EXPORT (UTF-8 BOM + Formula-Injection Safe)
 */
export function exportReportsExcelCsv(levelFilter: LevelId | 'all' = 'all'): void {
  const full = buildCumulativeDirectory(appState.results, 'avg', '');
  const list = levelFilter === 'all' ? full : full.filter((s) => s.levelId === levelFilter);
  if (!list.length) {
    toast('لا توجد بيانات طلاب للتصدير بعد.', 'warn');
    return;
  }
  const header = ['الترتيب', 'اسم الطالب', 'المستوى', 'عدد الاختبارات', 'المعدل %', 'المحصلة', 'الحد الأقصى', 'الاتجاه', 'الحضور', 'النجوم', 'التقدير', 'المخالفات'];
  const rows = list.map((s, idx) => {
    const tr = computeStudentTrend(s.displayName, appState.results);
    const att = getStudentAttendanceStats(s.displayName);
    return [
      String(idx + 1),
      s.displayName,
      s.levelId,
      String(s.examCount),
      String(s.avgPct),
      String(s.totalScore),
      String(s.totalMax),
      tr.direction === 'single' ? 'اختبار واحد' : (tr.symbol + ' ' + tr.label),
      String(att.present),
      String(att.merits),
      resolveGradeLabel(s.avgPct),
      String(s.totalViolations)
    ].map((c) => csvSafeCell(c)).join(',');
  });
  const csv = '\uFEFF' + [header.map((c) => csvSafeCell(c)).join(','), ...rows].join('\r\n');
  triggerBlobDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), 'تقرير_طلاب_التوحيد_' + levelFilter + '_' + Date.now() + '.csv');
  toast('✅ تم تصدير جدول التقارير لـ Excel (عربي UTF-8 BOM) بنجاح!', 'ok');
}

/**
 * 11. MULTI-PAGE PRINTABLE A4 EXECUTIVE BOOKLET (All Students + Level Comparison + Intervention List)
 */
export function exportFullPrintableReportsBooklet(): void {
  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');
  if (!allDir.length) {
    toast('لا توجد نتائج طلاب لتصدير الكتيّب بعد.', 'warn');
    return;
  }
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const lvStats = computeLevelComparisonStats(appState.results);
  const overallAvg = Math.round(allDir.reduce((s, x) => s + x.avgPct, 0) / allDir.length);
  const needHelp = allDir.filter((s) => s.avgPct < passMark);

  const html =
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>كتيّب التقارير الشامل — ' + esc(appState.settings.schoolName) + '</title>' +
    '<style>@page{size:A4;margin:14mm;}body{font-family:Cairo,Tahoma,sans-serif;color:#0F172A;margin:0;padding:12px;}' +
    '.page{page-break-after:always;border:1.5px solid #CBD5E1;border-radius:12px;padding:18px 20px;margin-bottom:18px;}' +
    'h1{margin:0 0 6px;font-size:21px;color:#0B1F3A;}h2{margin:14px 0 8px;font-size:16px;color:#0F766E;}' +
    '.kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0;}' +
    '.kpi div{border:1px solid #CBD5E1;border-radius:8px;padding:10px;text-align:center;}' +
    '.kpi strong{display:block;font-size:20px;color:#0284C7;}' +
    'table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px;}' +
    'th,td{border:1px solid #CBD5E1;padding:6px 8px;text-align:right;}th{background:#F1F5F9;font-weight:900;}' +
    '.ok{color:#059669;font-weight:900;}.bad{color:#DC2626;font-weight:900;}</style></head><body>' +
    '<section class="page"><h1>📊 كتيّب التقارير التنفيذي الشامل — ' + esc(appState.settings.schoolName) + '</h1>' +
    '<p>إشراف: <strong>' + esc(appState.settings.signature) + '</strong> • التاريخ: ' + esc(formatDualDate()) + '</p>' +
    '<div class="kpi"><div><strong>' + allDir.length + '</strong>إجمالي الطلاب</div><div><strong>' + appState.exams.length + '</strong>الاختبارات</div><div><strong>' + overallAvg + '%</strong>المتوسط العام</div><div><strong>' + needHelp.length + '</strong>للمتابعة</div></div>' +
    '<h2>1. مقارنة المستويات الثلاثة</h2><table><thead><tr><th>المستوى</th><th>الطلاب</th><th>الأوراق</th><th>المتوسط</th><th>نسبة النجاح</th></tr></thead><tbody>' +
    lvStats.map((lv) => '<tr><td><strong>' + esc(lv.label) + '</strong> (' + lv.levelId + ')</td><td>' + lv.uniqueStudents + '</td><td>' + lv.submissions + '</td><td class="ok">' + lv.avgPct + '%</td><td>' + lv.passRate + '%</td></tr>').join('') +
    '</tbody></table>' +
    '<h2>2. قائمة المتابعة العاجلة (دون ' + passMark + '%)</h2>' +
    (needHelp.length
      ? '<table><thead><tr><th>#</th><th>الطالب</th><th>المستوى</th><th>الاختبارات</th><th>المعدل</th></tr></thead><tbody>' +
        needHelp.map((s, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(s.displayName) + '</td><td>' + s.levelId + '</td><td>' + s.examCount + '</td><td class="bad">' + s.avgPct + '%</td></tr>').join('') +
        '</tbody></table>'
      : '<p class="ok">✅ جميع الطلاب فوق درجة النجاح.</p>') +
    '</section>' +
    '<section class="page"><h1>📚 الكشف التراكمي الكامل لجميع الطلاب (' + allDir.length + ')</h1>' +
    '<table><thead><tr><th>#</th><th>اسم الطالب</th><th>المستوى</th><th>الاختبارات</th><th>المحصلة</th><th>المعدل</th><th>الحضور / النجوم</th><th>التقدير</th></tr></thead><tbody>' +
    allDir.map((s, i) => {
      const att = getStudentAttendanceStats(s.displayName);
      return '<tr><td>' + (i + 1) + '</td><td><strong>' + esc(s.displayName) + '</strong></td><td>' + s.levelId + '</td><td>' + s.examCount + '</td><td>' + s.totalScore + '/' + s.totalMax + '</td><td class="' + (s.avgPct >= passMark ? 'ok' : 'bad') + '">' + s.avgPct + '%</td><td>' + att.present + ' يوم / ' + att.merits + ' ⭐</td><td>' + esc(resolveGradeLabel(s.avgPct)) + '</td></tr>';
    }).join('') +
    '</tbody></table></section></body></html>';

  triggerBlobDownload(new Blob([html], { type: 'text/html;charset=utf-8;' }), 'كتيب_التقارير_الشامل_A4_' + Date.now() + '.html');
  toast('✅ تم تصدير كتيّب التقارير الشامل A4 للطباعة بنجاح!', 'ok');
}

/**
 * 12. UNIFIED ZERO-CRASH VISUAL REPORTS, COMPARISONS & STREAMING BATCH SHARE STUDIO MODAL
 */

/**
 * 13. EXECUTIVE WEEKLY/MONTHLY SCHOOL DIGEST HD CARD (Pure Canvas 2D — Light/Dark Adaptive!)
 * Summarizes school-wide KPIs, L1/L2/L3 snapshot, 90%+ Mastery Streak Champions & Top Pedagogical Action!
 */
export async function renderWeeklyTeacherDigestCard(opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = opts.ratio === '1:1' ? 1080 : 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale);
  const pal = getReportPalette(opts.theme);
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');
  const lvStats = computeLevelComparisonStats(appState.results);
  const streaks = detectMasteryStreakStudents(appState.results, 90);
  const needHelp = allDir.filter((s) => s.avgPct < passMark);
  const overallAvg = allDir.length ? Math.round(allDir.reduce((s, x) => s + x.avgPct, 0) / allDir.length) : 0;
  const passRate = allDir.length ? Math.round((allDir.filter((x) => x.avgPct >= passMark).length / allDir.length) * 100) : 0;

  drawReportShell(
    ctx, W, H, 'الملخص التنفيذي الشامل للمدرسة',
    'التقرير القيادي الموجز للأداء العام',
    'الطلاب: ' + allDir.length + '  •  الاختبارات: ' + appState.exams.length + '  •  الأوراق: ' + appState.results.length,
    '#8B3F0C', '#C96A1B'
  );

  drawKpiRow(ctx, 242, W, [
    { label: 'متوسط المدرسة', value: overallAvg + '%', color: overallAvg >= 85 ? '#34D399' : '#F5C451' },
    { label: 'نسبة النجاح', value: passRate + '%', color: '#34D399' },
    { label: 'سلسلة إتقان 90%+', value: String(streaks.length), color: '#38BDF8' },
    { label: 'قائمة المتابعة', value: String(needHelp.length), color: needHelp.length ? '#FB7185' : '#34D399' }
  ]);

  // 3-Level Compact Horizontal Strip
  const lvY = 374;
  ctx.fillStyle = pal.cardBg;
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, lvY, W - 112, 198, 22);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = pal.ink;
  ctx.font = '900 20px Cairo, sans-serif';
  ctx.fillText('📊 مقارنة سريعة بين المستويات الثلاثة', W - 82, lvY + 32);

  const lvCols = ['#16A34A', '#2563EB', '#D97706'];
  lvStats.forEach((lv, idx) => {
    const ry = lvY + 78 + idx * 42;
    ctx.textAlign = 'right';
    ctx.fillStyle = pal.ink;
    ctx.font = '800 17px Cairo, sans-serif';
    ctx.fillText(lv.label.slice(0, 18) + ' (' + lv.uniqueStudents + ')', W - 82, ry);
    const bx = 175, bw = W - 475;
    ctx.fillStyle = pal.isLight ? 'rgba(180,114,42,0.14)' : 'rgba(255,255,255,0.09)';
    roundRect(ctx, bx, ry - 9, bw, 18, 9);
    ctx.fill();
    if (lv.avgPct > 0) {
      ctx.fillStyle = lvCols[idx % 3];
      const fw = Math.max(18, Math.round((bw * Math.min(100, lv.avgPct)) / 100));
      roundRect(ctx, bx + bw - fw, ry - 9, fw, 18, 9);
      ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = lvCols[idx % 3];
    ctx.font = '900 18px Cairo, sans-serif';
    ctx.fillText(lv.avgPct + '% • نجاح ' + lv.passRate + '%', 78, ry);
  });

  // Mastery Streak Champions Box (90%+ consecutive!)
  const chY = 594;
  const chH = H === 1080 ? 220 : 374;
  ctx.fillStyle = pal.cardBg;
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, chY, W - 112, chH, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = pal.isLight ? '#9A4A0F' : '#FDE68A';
  ctx.font = '900 20px Cairo, sans-serif';
  ctx.fillText('🏆 فرسان الإتقان المتواصل (90%+ في اختبارَين متتاليين فأكثر)', W - 82, chY + 34);

  const showList = streaks.length ? streaks : allDir.slice(0, 5).map((s) => ({
    studentName: s.displayName, streakCount: s.examCount, avgPct: s.avgPct, latestPct: s.avgPct, levelId: s.levelId
  }));
  const maxShow = H === 1080 ? 3 : 5;
  if (!showList.length) {
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.muted;
    ctx.font = '700 20px Cairo, sans-serif';
    ctx.fillText('ستظهر قائمة الأبطال تلقائياً فور توفر نتائج الطلاب.', W / 2, chY + chH / 2);
  } else {
    const medals = ['🥇', '🥈', '🥉', '🌟', '⭐'];
    showList.slice(0, maxShow).forEach((st, idx) => {
      const ry = chY + 84 + idx * 54;
      if (ry > chY + chH - 22) return;
      ctx.fillStyle = idx < 3 ? pal.rowAlt : 'transparent';
      roundRect(ctx, 74, ry - 20, W - 148, 44, 12);
      ctx.fill();

      ctx.textAlign = 'right';
      ctx.fillStyle = pal.ink;
      ctx.font = '800 19px Cairo, sans-serif';
      ctx.fillText((medals[idx] || ((idx + 1) + '.')) + '  ' + maskStudentLabel(st.studentName, idx, opts.privacyMask).slice(0, 30), W - 92, ry);

      ctx.textAlign = 'left';
      ctx.fillStyle = pal.green;
      ctx.font = '900 19px Cairo, sans-serif';
      ctx.fillText(st.avgPct + '%  (' + st.streakCount + '× ' + st.levelId + ')', 92, ry);
    });
  }

  // Executive Recommendation Banner
  const recY = chY + chH + 18;
  const recH = Math.max(92, H - 122 - recY);
  ctx.fillStyle = pal.isLight ? 'rgba(22, 163, 74, 0.10)' : 'rgba(16, 185, 129, 0.14)';
  ctx.strokeStyle = pal.green;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, recY, W - 112, recH, 20);
  ctx.fill();
  ctx.stroke();

  const summaryAdvice = needHelp.length
    ? ('يُوصى بفتح اختبار مراجعة متباعدة (Leitner) لدعم ' + needHelp.length + ' طالب دون ' + passMark + '% وتكريم ' + streaks.length + ' متفوّق.')
    : ('أداء صفّي متميّز بنسبة نجاح ' + passRate + '% — يُوصى بمواصلة التحدي التطبيقي وتكريم فرسان السلسلة الذهبية.');

  ctx.textAlign = 'right';
  ctx.fillStyle = pal.green;
  ctx.font = '900 18px Cairo, sans-serif';
  ctx.fillText('🧭 التوصية التنفيذية للأسبوع:', W - 82, recY + 32);
  ctx.fillStyle = pal.ink;
  ctx.font = '700 18px Cairo, sans-serif';
  ctx.fillText(summaryAdvice, W - 82, recY + 68, W - 164);

  return finalizeCanvasCard(cv, 'الملخص_التنفيذي_للمدرسة', 'الملخص التنفيذي الشامل للمدرسة', W, H);
}


/**
 * 14. ATTENDANCE & BEHAVIORAL STARS HONOR ROLL HD CARD (Pure Canvas 2D — Light/Dark Adaptive!)
 */
export async function renderAttendanceHonorCard(opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = opts.ratio === '1:1' ? 1080 : 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale);
  const pal = getReportPalette(opts.theme);

  const map = new Map<string, { name: string; pres: number; abs: number; late: number; stars: number }>();
  (appState.attendance || []).forEach((rec) => {
    const touch = (nm: string) => {
      const k = normAr(nm);
      if (!k) return null;
      if (!map.has(k)) map.set(k, { name: nm, pres: 0, abs: 0, late: 0, stars: 0 });
      return map.get(k)!;
    };
    (rec.present || []).forEach((nm) => { const e = touch(nm); if (e) e.pres++; });
    (rec.absent || []).forEach((nm) => { const e = touch(nm); if (e) e.abs++; });
    (rec.late || []).forEach((nm) => { const e = touch(nm); if (e) e.late++; });
    Object.entries(rec.merits || {}).forEach(([nm, v]) => { const e = touch(nm); if (e) e.stars += Number(v) || 0; });
  });

  const ranked = Array.from(map.values())
    .sort((a, b) => (b.stars - a.stars) || (b.pres - a.pres))
    .slice(0, H === 1080 ? 7 : 10);
  const totalSessions = (appState.attendance || []).length;
  const totalStars = Array.from(map.values()).reduce((s, x) => s + x.stars, 0);

  drawReportShell(
    ctx, W, H, 'لوحة شرف المواظبة والنجوم السلوكية',
    'فرسان الحضور والانضباط والتميّز',
    'جلسات التحضير: ' + totalSessions + '  •  إجمالي نجوم التميّز: ' + totalStars + ' ⭐',
    '#0F766E', '#B45309'
  );

  drawKpiRow(ctx, 242, W, [
    { label: 'الطلاب المرصودون', value: String(map.size), color: '#38BDF8' },
    { label: 'جلسات التحضير', value: String(totalSessions), color: '#34D399' },
    { label: 'إجمالي النجوم', value: totalStars + ' ⭐', color: '#F5C451' }
  ]);

  const boxY = 374, boxH = H - 500;
  ctx.fillStyle = pal.cardBg;
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, boxY, W - 112, boxH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = pal.isLight ? '#9A4A0F' : '#FDE68A';
  ctx.font = '900 21px Cairo, sans-serif';
  ctx.fillText('⭐ ترتيب أبطال المواظبة والتميّز السلوكي', W - 82, boxY + 34);

  const medals = ['🥇', '🥈', '🥉'];
  if (!ranked.length) {
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.muted;
    ctx.font = '700 21px Cairo, sans-serif';
    ctx.fillText('سجّل الحضور أو امنح نجوم التميّز من تبويب «الحضور» لتظهر لوحة الشرف هنا.', W / 2, boxY + boxH / 2);
  } else {
    ranked.forEach((st, idx) => {
      const ry = boxY + 84 + idx * 66;
      if (ry > boxY + boxH - 26) return;
      ctx.fillStyle = idx < 3 ? pal.rowAlt : 'transparent';
      roundRect(ctx, 74, ry - 24, W - 148, 54, 14);
      ctx.fill();

      ctx.textAlign = 'right';
      ctx.fillStyle = pal.ink;
      ctx.font = (idx < 3 ? '900' : '800') + ' 20px Cairo, sans-serif';
      const rk = idx < 3 ? medals[idx] : ((idx + 1) + '.');
      ctx.fillText(rk + '  ' + maskStudentLabel(st.name, idx, opts.privacyMask).slice(0, 30), W - 92, ry - 2);
      ctx.fillStyle = pal.muted;
      ctx.font = '700 14px Cairo, sans-serif';
      const totDays = st.pres + st.abs + st.late;
      const rate = totDays > 0 ? Math.round((st.pres / totDays) * 100) : 100;
      ctx.fillText('حضور: ' + st.pres + ' يوم • غياب: ' + st.abs + ' • التزام ' + rate + '%', W - 92, ry + 20);

      ctx.textAlign = 'left';
      ctx.fillStyle = pal.amber;
      ctx.font = '900 23px Cairo, sans-serif';
      ctx.fillText(st.stars + ' ⭐', 92, ry + 4);
    });
  }

  return finalizeCanvasCard(cv, 'لوحة_الحضور_والنجوم', 'لوحة شرف المواظبة والنجوم السلوكية', W, H);
}

/**
 * 15. SUBJECT-BY-SUBJECT SCHOOL PERFORMANCE MATRIX HD CARD (Pure Canvas 2D — Light/Dark Adaptive!)
 */
export async function renderSubjectsBreakdownCard(opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = opts.ratio === '1:1' ? 1080 : 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale);
  const pal = getReportPalette(opts.theme);
  const passMark = Number(appState.settings.defaultPassMark || 60);

  const examSubj = new Map<string, string>();
  (appState.exams || []).forEach((e) => examSubj.set(e.examId, (e.subject || 'عام').trim() || 'عام'));

  const bySubj = new Map<string, { subject: string; sumPct: number; count: number; passed: number; exams: Set<string> }>();
  (appState.results || []).forEach((r) => {
    const subj = examSubj.get(r.examId) || 'عام';
    const cur = bySubj.get(subj) || { subject: subj, sumPct: 0, count: 0, passed: 0, exams: new Set<string>() };
    const p = Number(r.percentage) || 0;
    cur.sumPct += p;
    cur.count++;
    if (p >= passMark) cur.passed++;
    cur.exams.add(r.examId);
    bySubj.set(subj, cur);
  });

  const rows = Array.from(bySubj.values())
    .map((x) => ({
      subject: x.subject,
      avg: Math.round(x.sumPct / Math.max(1, x.count)),
      passRate: Math.round((x.passed / Math.max(1, x.count)) * 100),
      papers: x.count,
      examCnt: x.exams.size
    }))
    .sort((a, b) => b.avg - a.avg);

  drawReportShell(
    ctx, W, H, 'مصفوفة أداء المواد الدراسية',
    'تحليل ومقارنة الأداء حسب المادة',
    'المواد المرصودة: ' + rows.length + '  •  إجمالي أوراق الاختبارات: ' + appState.results.length,
    '#1D4ED8', '#0F766E'
  );

  const boxY = 248, boxH = H - 376;
  ctx.fillStyle = pal.cardBg;
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, boxY, W - 112, boxH, 24);
  ctx.fill();
  ctx.stroke();

  if (!rows.length) {
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.muted;
    ctx.font = '700 22px Cairo, sans-serif';
    ctx.fillText('ستظهر مصفوفة مقارنة المواد فور وصول نتائج الاختبارات.', W / 2, boxY + boxH / 2);
  } else {
    const maxShow = H === 1080 ? 6 : 8;
    const step = Math.min(110, Math.floor((boxH - 44) / Math.max(1, Math.min(maxShow, rows.length))));
    const barCols = ['#16A34A', '#2563EB', '#D97706', '#7C3AED', '#0F766E'];
    rows.slice(0, maxShow).forEach((row, idx) => {
      const ry = boxY + 28 + idx * step;
      ctx.fillStyle = idx % 2 === 0 ? pal.rowAlt : 'transparent';
      roundRect(ctx, 74, ry, W - 148, step - 12, 16);
      ctx.fill();

      const col = barCols[idx % barCols.length];
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = pal.ink;
      ctx.font = '900 21px Cairo, sans-serif';
      ctx.fillText((idx + 1) + '. ' + row.subject.slice(0, 28), W - 94, ry + 26);

      ctx.textAlign = 'left';
      ctx.fillStyle = col;
      ctx.font = '900 24px Cairo, sans-serif';
      ctx.fillText(row.avg + '%', 94, ry + 26);

      const bx = 94, bw = W - 188, by = ry + 52;
      ctx.fillStyle = pal.isLight ? 'rgba(180,114,42,0.14)' : 'rgba(255,255,255,0.09)';
      roundRect(ctx, bx, by, bw, 16, 8);
      ctx.fill();
      if (row.avg > 0) {
        ctx.fillStyle = col;
        const fw = Math.max(18, Math.round((bw * Math.min(100, row.avg)) / 100));
        roundRect(ctx, bx + bw - fw, by, fw, 16, 8);
        ctx.fill();
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = pal.muted;
      ctx.font = '700 14px Cairo, sans-serif';
      ctx.fillText(row.examCnt + ' اختبار • ' + row.papers + ' ورقة • نسبة النجاح: ' + row.passRate + '%', W - 94, ry + 84);
    });
  }

  return finalizeCanvasCard(cv, 'مصفوفة_أداء_المواد', 'مصفوفة مقارنة المواد الدراسية', W, H);
}


/**
 * 16. COMPREHENSIVE TERM EXECUTIVE PORTFOLIO HD CARD (Pure Canvas 2D — Light/Dark Adaptive!)
 * Unites School KPIs + KR-20 Reliability + L1/L2/L3 Levels + Time-vs-Accuracy Quadrants + Top 3 Champions + Attendance!
 */
export async function renderTermExecutiveSummaryCard(opts: ReportRenderOpts = {}): Promise<RenderedReportCard> {
  await ensureFontsLoaded();
  const W = 1080, H = opts.ratio === '1:1' ? 1080 : 1350;
  const { cv, ctx } = makeHdCanvas(W, H, opts.scale);
  const pal = getReportPalette(opts.theme);
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');
  const lvStats = computeLevelComparisonStats(appState.results);
  const rel = computeTestReliabilityStats(appState.results);
  const quad = computeTimeAccuracyQuadrants(appState.results, passMark);
  const overallAvg = allDir.length ? Math.round(allDir.reduce((s, x) => s + x.avgPct, 0) / allDir.length) : 0;
  const passRate = allDir.length ? Math.round((allDir.filter((x) => x.avgPct >= passMark).length / allDir.length) * 100) : 0;
  const totalStars = (appState.attendance || []).reduce(
    (sum, rec) => sum + Object.values(rec.merits || {}).reduce((s2, v) => s2 + (Number(v) || 0), 0),
    0
  );

  drawReportShell(
    ctx, W, H, 'الحصاد الفصلي التنفيذي الشامل',
    'التقرير الفصلي الموحّد — ' + (appState.settings.schoolName || 'مدرسة التوحيد'),
    allDir.length + ' طالب • ' + appState.exams.length + ' اختبار • ' + appState.results.length + ' ورقة • ' + (appState.attendance || []).length + ' جلسة حضور',
    '#7C2D12', '#B45309'
  );

  drawKpiRow(ctx, 242, W, [
    { label: 'متوسط المدرسة', value: overallAvg + '%', color: overallAvg >= 85 ? '#34D399' : '#F5C451' },
    { label: 'النجاح / الوسيط', value: passRate + '% • ' + rel.median + '%', color: '#34D399' },
    { label: 'الثبات / SD', value: (rel.kr20 !== null ? ('KR ' + rel.kr20) : ('SD ' + rel.stdDev)), color: '#38BDF8' },
    { label: 'نجوم التميّز', value: totalStars + ' ⭐', color: '#FDE68A' }
  ]);

  // Levels Snapshot Box
  const lvY = 374;
  ctx.fillStyle = pal.cardBg;
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, lvY, W - 112, 186, 22);
  ctx.fill();
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = pal.ink;
  ctx.font = '900 19px Cairo, sans-serif';
  ctx.fillText('🎯 حصاد المستويات الثلاثة (L1 / L2 / L3)', W - 82, lvY + 30);

  const lvCols = ['#16A34A', '#2563EB', '#D97706'];
  lvStats.forEach((lv, idx) => {
    const ry = lvY + 72 + idx * 40;
    ctx.textAlign = 'right';
    ctx.fillStyle = pal.ink;
    ctx.font = '800 17px Cairo, sans-serif';
    ctx.fillText(lv.label.slice(0, 18) + ' (' + lv.uniqueStudents + ')', W - 82, ry);
    const bx = 180, bw = W - 480;
    ctx.fillStyle = pal.isLight ? 'rgba(180,114,42,0.14)' : 'rgba(255,255,255,0.09)';
    roundRect(ctx, bx, ry - 8, bw, 16, 8);
    ctx.fill();
    if (lv.avgPct > 0) {
      ctx.fillStyle = lvCols[idx % 3];
      const fw = Math.max(16, Math.round((bw * Math.min(100, lv.avgPct)) / 100));
      roundRect(ctx, bx + bw - fw, ry - 8, fw, 16, 8);
      ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = lvCols[idx % 3];
    ctx.font = '900 17px Cairo, sans-serif';
    ctx.fillText(lv.avgPct + '% • نجاح ' + lv.passRate + '%', 78, ry);
  });

  // Time-vs-Accuracy Quadrants 4-Tile Strip
  const qY = 580;
  ctx.fillStyle = pal.cardBg;
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, qY, W - 112, 164, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = pal.ink;
  ctx.font = '900 19px Cairo, sans-serif';
  ctx.fillText('⏱️ مصفوفة السرعة مقابل الدقة (الوسيط الزمني: ' + Math.round(quad.medianTimeSec / 60) + ' دقيقة)', W - 82, qY + 30);

  const qBoxes = [
    { lbl: '⚡ سريع ومتقن', v: String(quad.fastHigh), col: '#16A34A' },
    { lbl: '🎯 متأنٍ ومتقن', v: String(quad.steadyHigh), col: '#2563EB' },
    { lbl: '🏃 متسرّع', v: String(quad.rushedLow), col: '#D97706' },
    { lbl: '🧩 يحتاج دعماً', v: String(quad.slowLow), col: '#DC2626' }
  ];
  const qbW = Math.floor((W - 160 - 36) / 4);
  qBoxes.forEach((qb, idx) => {
    const qx = W - 80 - qbW - idx * (qbW + 12);
    ctx.fillStyle = pal.rowAlt;
    roundRect(ctx, qx, qY + 56, qbW, 88, 14);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = qb.col;
    ctx.font = '900 28px Cairo, sans-serif';
    ctx.fillText(qb.v, qx + qbW / 2, qY + 88);
    ctx.fillStyle = pal.muted;
    ctx.font = '800 15px Cairo, sans-serif';
    ctx.fillText(qb.lbl, qx + qbW / 2, qY + 124, qbW - 10);
  });

  // Top 3 Champions Honor Strip (on 4:5 taller canvas)
  if (H > 1120) {
    const topY = 764;
    ctx.fillStyle = pal.cardBg;
    ctx.strokeStyle = pal.cardBorder;
    ctx.lineWidth = 1.5;
    roundRect(ctx, 56, topY, W - 112, 294, 22);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'right';
    ctx.fillStyle = pal.isLight ? '#9A4A0F' : '#FDE68A';
    ctx.font = '900 20px Cairo, sans-serif';
    ctx.fillText('🏆 فرسان الصدارة للفصل الدراسي', W - 82, topY + 34);

    const medals = ['🥇', '🥈', '🥉', '🌟'];
    const tops = allDir.slice(0, 4);
    if (!tops.length) {
      ctx.textAlign = 'center';
      ctx.fillStyle = pal.muted;
      ctx.font = '700 20px Cairo, sans-serif';
      ctx.fillText('ستظهر لوحة الصدارة فور توفر النتائج.', W / 2, topY + 150);
    } else {
      tops.forEach((st, idx) => {
        const ry = topY + 84 + idx * 54;
        ctx.fillStyle = idx === 0 ? pal.rowAlt : 'transparent';
        roundRect(ctx, 74, ry - 20, W - 148, 44, 12);
        ctx.fill();
        ctx.textAlign = 'right';
        ctx.fillStyle = pal.ink;
        ctx.font = (idx === 0 ? '900' : '800') + ' 19px Cairo, sans-serif';
        ctx.fillText(medals[idx] + '  ' + maskStudentLabel(st.displayName, idx, opts.privacyMask).slice(0, 32), W - 92, ry);
        ctx.textAlign = 'left';
        ctx.fillStyle = pal.green;
        ctx.font = '900 20px Cairo, sans-serif';
        ctx.fillText(st.avgPct + '% (' + st.examCount + ' اختبارات)', 92, ry);
      });
    }
  }

  // Final Executive Summary Strip
  const sumY = H > 1120 ? 1078 : 764;
  const sumH = Math.max(96, H - 122 - sumY);
  ctx.fillStyle = pal.isLight ? 'rgba(22, 163, 74, 0.10)' : 'rgba(16, 185, 129, 0.14)';
  ctx.strokeStyle = pal.green;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 56, sumY, W - 112, sumH, 20);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = pal.green;
  ctx.font = '900 18px Cairo, sans-serif';
  ctx.fillText('🎓 الخلاصة القيادية • ' + rel.verdictAr, W - 82, sumY + 34);
  ctx.fillStyle = pal.ink;
  ctx.font = '700 17px Cairo, sans-serif';
  ctx.fillText(quad.summaryAr.slice(0, 86), W - 82, sumY + 72, W - 164);

  return finalizeCanvasCard(cv, 'الحصاد_الفصلي_التنفيذي', 'الحصاد الفصلي التنفيذي الشامل', W, H);
}

export function openVisualReportsStudioModal(initial: {
  tab?: ReportStudioTab;
  studentName?: string;
  levelId?: LevelId;
  examId?: string;
} = {}): void {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;

  t.textContent = '📊 استوديو التقارير التفصيلية والمشاركة الآمنة';
  b.innerHTML = '';

  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');
  const metas = getActiveLevelMeta();

  const wsSaved = loadWorkspacePrefs();
  const validTabs: ReportStudioTab[] = ['student', 'batch', 'compare', 'level', 'exam', 'all'];
  const savedTab = validTabs.includes(wsSaved.lastReportTab as ReportStudioTab) ? (wsSaved.lastReportTab as ReportStudioTab) : 'student';
  let activeTab: ReportStudioTab = initial.tab || savedTab;
  let selStudent = initial.studentName || allDir[0]?.displayName || '';
  let selStudentSubMode: 'progress' | 'dossier' | 'mistakes' = 'progress';
  let selLevel: LevelId | 'compare' = initial.levelId || 'L1';
  let selExamId = initial.examId || appState.exams[0]?.examId || '';
  let selExamSubMode: 'full' | 'absentees' = 'full';
  let selExamBeforeId = appState.exams[1]?.examId || appState.exams[0]?.examId || '';
  let selExamAfterId = appState.exams[0]?.examId || '';
  let selCompareMode: 'improved' | 'attention' | 'students' | 'exams' = 'improved';
  let selAllLevel: LevelId | 'all' = 'all';
  let repScale: ReportQualityScale = 1.5;
  let repRatio: ReportRatioMode = '4:5';
  let repTheme: ReportThemeMode = 'light';
  activeReportTheme = 'light';
  let repPrivacyMask = false;
  let repCustomNote = '';
  const batchSelected = new Set<string>(allDir.slice(0, 6).map((s) => s.displayName));
  let lastPreviewCard: RenderedReportCard | null = null;
  let previewSeq = 0;

  // Mode Tabs Strip (6 Complete Modes)
  const tabStrip = document.createElement('div');
  tabStrip.id = 'rep-studio-tabs';
  tabStrip.className = 'h-strip';
  tabStrip.style.marginBottom = '8px';
  const tabs: Array<{ id: ReportStudioTab; label: string }> = [
    { id: 'student', label: '👤 كل شيء عن طالب' },
    { id: 'batch',   label: '📦 عدة طلاب (دفعة)' },
    { id: 'compare', label: '⚖️ مقارنات ومتابعة' },
    { id: 'level',   label: '🎯 مستوى مستقل' },
    { id: 'exam',    label: '📝 اختبار وغياب' },
    { id: 'all',     label: '📚 جميع الطلاب' }
  ];

  // Compact Export Options Strip
  const optBar = document.createElement('div');
  optBar.id = 'rep-opt-bar';
  optBar.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:8px;';
  const qSel = document.createElement('select');
  qSel.id = 'rep-quality-sel';
  qSel.className = 'select';
  qSel.style.cssText = 'width:auto;padding:5px 8px;font-size:0.72rem;';
  qSel.innerHTML = '<option value="1.5" selected>HD خفيف وآمن للجوال (موصى به)</option><option value="2">HD فائق 2x</option>';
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
  const excelBtn = makeBtn('📑 Excel', 'btn-outline btn-xs', () => exportReportsExcelCsv(selAllLevel));
  const bookBtn = makeBtn('🖨️ كتيّب A4', 'btn-outline btn-xs', () => exportFullPrintableReportsBooklet());
  const thSel = document.createElement('select');
  thSel.id = 'rep-theme-sel';
  thSel.className = 'select';
  thSel.style.cssText = 'width:auto;padding:5px 8px;font-size:0.72rem;';
  thSel.innerHTML = '<option value="light" selected>☀️ بطاقة فاتحة دافئة</option><option value="dark">🌙 بطاقة داكنة فاخرة</option>';
  optBar.append(thSel, qSel, rSel, privLbl, excelBtn, bookBtn);

  // Live Preview Stage
  const prevWrap = document.createElement('div');
  prevWrap.id = 'rep-preview-wrap';
  prevWrap.style.cssText = 'border-radius:16px;overflow:hidden;border:1.5px solid var(--border);background:#FBF6EE;margin-bottom:10px;text-align:center;';
  const prevImg = document.createElement('img');
  prevImg.id = 'rep-preview-img';
  prevImg.alt = 'معاينة التقرير';
  prevImg.style.cssText = 'width:100%;max-height:330px;object-fit:contain;display:block;margin:0 auto;';
  const prevStatus = document.createElement('div');
  prevStatus.className = 'muted';
  prevStatus.style.cssText = 'padding:8px;font-size:0.74rem;font-weight:800;';
  prevWrap.append(prevImg, prevStatus);

  const controlsHost = document.createElement('div');
  controlsHost.id = 'rep-controls-host';

  b.append(tabStrip, optBar, prevWrap, controlsHost);
  $('modal-sheet')?.classList.remove('hidden');

  const getOpts = (): ReportRenderOpts => {
    activeReportTheme = repTheme;
    return {
    scale: repScale,
    ratio: repRatio,
    theme: repTheme,
    privacyMask: repPrivacyMask,
    customNote: repCustomNote
  }; };

  const updatePreview = async () => {
    const mySeq = ++previewSeq;
    prevStatus.textContent = 'جارٍ تجهيز المعاينة عالية الدقة...';
    try {
      let card: RenderedReportCard | null = null;
      const rOpts = getOpts();
      if (activeTab === 'student') {
        if (!selStudent) { prevImg.src = ''; prevStatus.textContent = 'لا توجد نتائج طلاب بعد لعرض المعاينة.'; lastPreviewCard = null; return; }
        card = selStudentSubMode === 'dossier'
          ? await renderStudentFullDossierCard(selStudent, rOpts)
          : selStudentSubMode === 'mistakes'
            ? await renderStudentMistakesSummaryCard(selStudent, rOpts)
            : await renderStudentProgressReportCard(selStudent, undefined, rOpts);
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
        } else if (selCompareMode === 'attention') {
          card = await renderNeedsAttentionReportCard(rOpts);
        } else {
          card = await renderMostImprovedCard(rOpts);
        }
      } else if (activeTab === 'level') {
        card = selLevel === 'compare'
          ? await renderLevelsComparisonReportCard(rOpts)
          : await renderLevelStandaloneReportCard(selLevel, rOpts);
      } else if (activeTab === 'exam') {
        card = selExamSubMode === 'absentees'
          ? await renderExamAbsenteesCard(selExamId, rOpts)
          : await renderExamFullReportCard(selExamId, rOpts);
      } else {
        const list = selAllLevel === 'all' ? allDir : allDir.filter((s) => s.levelId === selAllLevel);
        if (!list.length) { prevImg.src = ''; prevStatus.textContent = 'لا توجد بيانات طلاب في هذا النطاق بعد.'; lastPreviewCard = null; return; }
        const passMark = Number(appState.settings.defaultPassMark || 60);
        const overallAvg = Math.round(list.reduce((s, x) => s + x.avgPct, 0) / list.length);
        const lvLabel = selAllLevel === 'all' ? 'جميع الطلاب' : (metas.find((m) => m.id === selAllLevel)?.label || selAllLevel);
        card = await renderAllStudentsAlbumSinglePage(list, 0, Math.max(1, Math.ceil(list.length / 10)), 10, passMark, overallAvg, lvLabel, rOpts);
      }
      if (mySeq !== previewSeq) return; // Discard stale preview!
      lastPreviewCard = card;
      prevImg.src = card.dataUrl;
      const kb = Math.max(1, Math.round((card.b64Data.length * 0.75) / 1024));
      prevStatus.textContent = '✅ ' + card.title + ' • خفيف وآمن (' + kb + ' KB • JPEG HD)';
    } catch (_) {
      if (mySeq === previewSeq) prevStatus.textContent = 'تعذّر توليد المعاينة حالياً.';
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
      const subStrip = document.createElement('div');
      subStrip.className = 'h-strip';
      subStrip.style.marginBottom = '8px';
      ([
        { id: 'progress' as const, label: '📈 مسار التطور 1-4' },
        { id: 'dossier' as const, label: '📋 الملف الشامل' },
        { id: 'mistakes' as const, label: '📌 أخطاؤه المتكررة' }
      ]).forEach((sm) => {
        const b2 = document.createElement('button');
        b2.type = 'button';
        b2.className = 'chip-btn' + (selStudentSubMode === sm.id ? ' active' : '');
        b2.textContent = sm.label;
        b2.onclick = () => { selStudentSubMode = sm.id; renderControls(); void updatePreview(); };
        subStrip.appendChild(b2);
      });
      controlsHost.appendChild(subStrip);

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
      row.style.marginBottom = '8px';
      row.append(
        makeBtn('📲 مشاركة هذه البطاقة', 'btn-success btn-sm', async () => {
          if (!lastPreviewCard) await updatePreview();
          if (!lastPreviewCard) return;
          await shareBase64File(lastPreviewCard.filename, lastPreviewCard.b64Data, lastPreviewCard.mime, lastPreviewCard.title, lastPreviewCard.title);
        }),
        makeBtn('💾 حفظ البطاقة', 'btn-primary btn-sm', async () => {
          if (!lastPreviewCard) await updatePreview();
          if (!lastPreviewCard) return;
          triggerBlobDownload(new Blob([dataUrlToUint8(lastPreviewCard.dataUrl) as BlobPart], { type: lastPreviewCard.mime }), lastPreviewCard.filename);
          toast('✅ تم حفظ البطاقة بنجاح!', 'ok');
        })
      );
      controlsHost.appendChild(row);
      controlsHost.appendChild(makeBtn('🚀 مشاركة حزمة الطالب الكاملة (3 بطاقات: التطور + الشامل + الأخطاء)', 'btn-gold btn-block btn-xs', async () => {
        if (!selStudent) { toast('اختر طالباً أولاً.', 'warn'); return; }
        setBusy(true, 'جارٍ تجهيز حزمة الطالب الكاملة (3 بطاقات)...');
        try {
          const rOpts = getOpts();
          await streamBatchShareCards(
            3,
            async (idx) => {
              const c = idx === 0
                ? await renderStudentProgressReportCard(selStudent, 1, rOpts)
                : idx === 1
                  ? await renderStudentFullDossierCard(selStudent, rOpts)
                  : await renderStudentMistakesSummaryCard(selStudent, rOpts);
              return { filename: c.filename, b64Data: c.b64Data, mime: c.mime };
            },
            {
              title: 'الحزمة الشاملة للطالب: ' + selStudent,
              caption: 'تقرير التطور والملف الشامل والأخطاء للطالب: ' + selStudent,
              zipFallbackName: 'حزمة_' + cleanFileSlug(selStudent) + '.zip',
              onProgress: (d, tot) => setBusy(true, 'جارٍ تجهيز البطاقة ' + d + ' من ' + tot + '...')
            }
          );
        } finally {
          setBusy(false);
        }
      }));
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
      listBox.style.cssText = 'max-height:180px;overflow-y:auto;border:1px solid var(--border);border-radius:14px;padding:6px;margin-bottom:8px;background:var(--surface-2);';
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
            cntEl.textContent = 'المحدّد للمشاركة الآمنة: ' + batchSelected.size + ' طالب';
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
      cntEl.textContent = 'المحدّد للمشاركة الآمنة: ' + batchSelected.size + ' طالب';
      controlsHost.append(listBox, cntEl);

      const runBatchStream = async (forceZip: boolean) => {
        const names = Array.from(batchSelected);
        if (!names.length) { toast('اختر طالباً واحداً على الأقل.', 'warn'); return; }
        const rOpts = getOpts();
        setBusy(true, 'جارٍ التجهيز المتدفّق الآمن (1/' + names.length + ')...');
        try {
          await streamBatchShareCards(
            names.length,
            async (idx) => {
              const card = await renderStudentProgressReportCard(names[idx], idx + 1, rOpts);
              return { filename: card.filename, b64Data: card.b64Data, mime: card.mime };
            },
            {
              title: 'تطور مستوى الطلاب (' + names.length + ')',
              caption: 'بطاقات تطور مستوى الطلاب 1..' + names.length + ' — ' + appState.settings.schoolName,
              zipFallbackName: 'بطاقات_تطور_الطلاب_' + names.length + '.zip',
              forceZip,
              onProgress: (d, tot) => setBusy(true, 'جارٍ تجهيز بطاقة ' + d + ' من ' + tot + ': ' + names[d - 1])
            }
          );
        } finally {
          setBusy(false);
        }
      };

      const actRow = document.createElement('div');
      actRow.className = 'grid-2';
      actRow.append(
        makeBtn('📲 مشاركة الكل دفعة واحدة', 'btn-success btn-sm', () => void runBatchStream(false)),
        makeBtn('📦 تنزيل الكل ZIP', 'btn-gold btn-sm', () => void runBatchStream(true))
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
        { id: 'attention' as const, label: '⚠️ متابعة عاجلة' },
        { id: 'students' as const, label: '👥 مقارنة 2–4 طلاب' },
        { id: 'exams' as const, label: '📊 قبلي ⇄ بعدي' }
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
        makeBtn('📲 مشاركة بطاقة المقارنة', 'btn-success btn-sm', async () => {
          if (!lastPreviewCard) await updatePreview();
          if (!lastPreviewCard) return;
          await shareBase64File(lastPreviewCard.filename, lastPreviewCard.b64Data, lastPreviewCard.mime, lastPreviewCard.title, lastPreviewCard.title);
        }),
        makeBtn('💾 حفظ البطاقة', 'btn-primary btn-sm', async () => {
          if (!lastPreviewCard) await updatePreview();
          if (!lastPreviewCard) return;
          triggerBlobDownload(new Blob([dataUrlToUint8(lastPreviewCard.dataUrl) as BlobPart], { type: lastPreviewCard.mime }), lastPreviewCard.filename);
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
        makeBtn('📲 مشاركة هذه البطاقة', 'btn-success btn-sm', async () => {
          if (!lastPreviewCard) await updatePreview();
          if (!lastPreviewCard) return;
          await shareBase64File(lastPreviewCard.filename, lastPreviewCard.b64Data, lastPreviewCard.mime, lastPreviewCard.title, lastPreviewCard.title);
        }),
        makeBtn('💾 حفظ البطاقة', 'btn-primary btn-sm', async () => {
          if (!lastPreviewCard) await updatePreview();
          if (!lastPreviewCard) return;
          triggerBlobDownload(new Blob([dataUrlToUint8(lastPreviewCard.dataUrl) as BlobPart], { type: lastPreviewCard.mime }), lastPreviewCard.filename);
          toast('✅ تم حفظ بطاقة المستوى!', 'ok');
        })
      );
      controlsHost.appendChild(row);
      controlsHost.appendChild(makeBtn('🚀 مشاركة الـ 3 مستويات + المقارنة (4 صور دفعة واحدة)', 'btn-gold btn-block btn-sm', async () => {
        const rOpts = getOpts();
        setBusy(true, 'جارٍ تجهيز بطاقات المستويات (1/4)...');
        try {
          await streamBatchShareCards(
            4,
            async (idx) => {
              const c = idx === 0
                ? await renderLevelStandaloneReportCard('L1', rOpts)
                : idx === 1
                  ? await renderLevelStandaloneReportCard('L2', rOpts)
                  : idx === 2
                    ? await renderLevelStandaloneReportCard('L3', rOpts)
                    : await renderLevelsComparisonReportCard(rOpts);
              return { filename: c.filename, b64Data: c.b64Data, mime: c.mime };
            },
            {
              title: 'تقارير المستويات والمقارنة',
              caption: 'تقارير المستويات الثلاثة والمقارنة الشاملة — ' + appState.settings.schoolName,
              zipFallbackName: 'تقارير_المستويات.zip',
              onProgress: (d, tot) => setBusy(true, 'جارٍ تجهيز بطاقة المستوى ' + d + ' من ' + tot + '...')
            }
          );
        } finally {
          setBusy(false);
        }
      }));
      return;
    }

    if (activeTab === 'exam') {
      const subStrip = document.createElement('div');
      subStrip.className = 'h-strip';
      subStrip.style.marginBottom = '8px';
      ([
        { id: 'full' as const, label: '📝 التقرير الشامل للاختبار' },
        { id: 'absentees' as const, label: '🚫 كشف المتغيّبين' }
      ]).forEach((sm) => {
        const b2 = document.createElement('button');
        b2.type = 'button';
        b2.className = 'chip-btn' + (selExamSubMode === sm.id ? ' active' : '');
        b2.textContent = sm.label;
        b2.onclick = () => { selExamSubMode = sm.id; renderControls(); void updatePreview(); };
        subStrip.appendChild(b2);
      });
      controlsHost.appendChild(subStrip);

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
        makeBtn('📲 مشاركة تقرير الاختبار', 'btn-success btn-sm', async () => {
          if (!lastPreviewCard) await updatePreview();
          if (!lastPreviewCard) return;
          await shareBase64File(lastPreviewCard.filename, lastPreviewCard.b64Data, lastPreviewCard.mime, lastPreviewCard.title, lastPreviewCard.title);
        }),
        makeBtn('💾 حفظ التقرير', 'btn-primary btn-sm', async () => {
          if (!lastPreviewCard) await updatePreview();
          if (!lastPreviewCard) return;
          triggerBlobDownload(new Blob([dataUrlToUint8(lastPreviewCard.dataUrl) as BlobPart], { type: lastPreviewCard.mime }), lastPreviewCard.filename);
          toast('✅ تم حفظ تقرير الاختبار!', 'ok');
        })
      );
      controlsHost.appendChild(row);
      return;
    }

    // activeTab === 'all' (Streaming Paginated Album 1, 2, 3, 4...)
    const lvSel = document.createElement('select');
    lvSel.className = 'select mb-10';
    lvSel.innerHTML = '<option value="all">جميع الطلاب (' + allDir.length + ')</option>' +
      metas.map((m) => '<option value="' + m.id + '">' + esc(m.label) + '</option>').join('');
    lvSel.value = selAllLevel;
    lvSel.onchange = () => { selAllLevel = (lvSel.value as LevelId | 'all') || 'all'; void updatePreview(); };
    controlsHost.appendChild(lvSel);

    const runAlbumStream = async (forceZip: boolean) => {
      const list = selAllLevel === 'all' ? allDir : allDir.filter((s) => s.levelId === selAllLevel);
      if (!list.length) { toast('لا توجد بيانات طلاب بعد.', 'warn'); return; }
      const pageSize = 10;
      const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
      const passMark = Number(appState.settings.defaultPassMark || 60);
      const overallAvg = Math.round(list.reduce((s, x) => s + x.avgPct, 0) / list.length);
      const lvLabel = selAllLevel === 'all' ? 'جميع الطلاب' : (metas.find((m) => m.id === selAllLevel)?.label || selAllLevel);
      const rOpts = getOpts();
      setBusy(true, 'جارٍ تجهيز ألبوم الكشف (1/' + totalPages + ')...');
      try {
        await streamBatchShareCards(
          totalPages,
          async (pIdx) => {
            const c = await renderAllStudentsAlbumSinglePage(list, pIdx, totalPages, pageSize, passMark, overallAvg, lvLabel, rOpts);
            return { filename: c.filename, b64Data: c.b64Data, mime: c.mime };
          },
          {
            title: 'الكشف الشامل للطلاب (' + totalPages + ' صفحات)',
            caption: 'الكشف التراكمي الشامل — ' + appState.settings.schoolName,
            zipFallbackName: 'الكشف_الشامل.zip',
            forceZip,
            onProgress: (d, tot) => setBusy(true, 'جارٍ تجهيز صفحة الكشف ' + d + ' من ' + tot + '...')
          }
        );
      } finally {
        setBusy(false);
      }
    };

    const row = document.createElement('div');
    row.className = 'grid-2';
    row.append(
      makeBtn('📲 مشاركة كل الصفحات دفعة واحدة', 'btn-success btn-sm', () => void runAlbumStream(false)),
      makeBtn('📦 تنزيل الكل ZIP', 'btn-gold btn-sm', () => void runAlbumStream(true))
    );
    controlsHost.appendChild(row);
  };

  thSel.onchange = () => { repTheme = (thSel.value === 'dark' ? 'dark' : 'light'); activeReportTheme = repTheme; prevWrap.style.background = repTheme === 'light' ? '#FBF6EE' : '#071124'; void updatePreview(); };
  qSel.onchange = () => { repScale = (Number(qSel.value) >= 2 ? 2 : 1.5) as ReportQualityScale; void updatePreview(); };
  rSel.onchange = () => { repRatio = (rSel.value === '1:1' ? '1:1' : '4:5') as ReportRatioMode; void updatePreview(); };
  privChk.onchange = () => { repPrivacyMask = privChk.checked; void updatePreview(); };
  renderControls();
  void updatePreview();
}
