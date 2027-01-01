import { appState, $, normAr } from '../core/state';
import { buildQrMatrix } from '../core/crypto-qr';
import type { AwardArchId, StudentResult } from '../core/types';
import { drawBgPhotoCover, drawSpotlightAndHorizon, drawWrappedRtl, fitFontSize, roundRect } from '../studio/renderer';


export const AWARD_HYBRID_SCENES: Array<{ id: string; name: string; prompt: string }> = [
  {
    id: 'cinematic_gold',
    name: '🏆 درع النور السينمائي 3D (مخمل كحلي وذهبي)',
    prompt: 'Luxury 3D award poster background on deep midnight-cobalt and emerald velvet, dramatic golden spotlight illuminating subtle sculpted 24k gold Islamic star ornaments and an open golden book along the outer bottom corners, wide calm dark open center reserved for crisp Arabic calligraphy'
  },
  {
    id: 'andalus_marble',
    name: '🕌 الرخام الأندلسي المذهّب 3D (عاجي فاخر)',
    prompt: 'Museum-grade 3D carved warm ivory alabaster Islamic arch and sculpted 24k gold arabesque floral relief framing the outer edges, luminous serene open cream center reserved for Arabic honor certificate typography, soft warm studio lighting'
  },
  {
    id: 'emerald_trophy',
    name: '🌿 الزمرد الملكي الفاخر 3D (إسلامي مهيب)',
    prompt: 'Cinematic fine-art deep emerald-green silk and brushed gold geometric crescent and lantern silhouettes glowing softly along the top and bottom edges, wide calm dark-emerald open center reserved for golden Arabic typography'
  },
  {
    id: 'warm_sunrise',
    name: '🌟 إشراقة البراعم الدافئة 3D (للأطفال 5–8)',
    prompt: 'Joyful sunlit 3D paper-cut lightbox award background with golden stars, crescent, and colorful open storybooks arranged gracefully around the outer border, bright clean warm-ivory center reserved for Arabic typography'
  }
];

export function formatDualDate(): string {
  const now = new Date();
  const greg = now.toLocaleDateString('ar-SY', { year: 'numeric', month: 'long', day: 'numeric' });
  if (!appState.settings.dualHijriDate) return greg;
  try {
    const hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', { day: 'numeric', month: 'long', year: 'numeric' }).format(now);
    return hijri + '  |  ' + greg;
  } catch (_) {
    return greg;
  }
}

export function calibratedPedagogicalPraise(
  pct: number,
  customNote?: string,
  studentName?: string,
  levelId?: string
): string {
  if (customNote && customNote.trim()) return customNote.trim();
  const prof = studentName ? appState.studentProfiles[normAr(studentName)] : undefined;
  const isF = prof?.gender === 'f';
  const isKids = levelId === 'L1';

  if (isF) {
    if (pct >= 95) return isKids
      ? 'ما شاء الله يا بطلتنا المبدعة! نجمة متألقة وإتقان رائع يبعث على الفخر، بارك الله فيكِ.'
      : 'ما شاء الله! همّة عالية وإتقان راسخ يبعث على الفخر، نفع الله بكِ وبعلمكِ وزادكِ تفوّقاً.';
    if (pct >= 85) return isKids
      ? 'أحسنتِ يا زهرة التفوق! أداء ممتاز ومثابرة جميلة، واصلي تألّقكِ الرائع.'
      : 'أداء ممتاز يدل على فهم متين ومثابرة طيبة، بارك الله فيكِ ووفّقكِ للمزيد.';
    if (pct >= 75) return 'أداء جيد جداً ومبشّر؛ بمراجعة هادئة للنقاط القليلة المتبقية تصلين للامتياز بإذن الله.';
    if (pct >= 60) return 'بداية طيبة ومبشّرة؛ خصّصي وقتاً هادئاً لمراجعة فقرات الدرس لترتقي بمستواكِ القادم.';
    if (pct >= 50) return 'خطوة أولى طيبة نحو التمكّن؛ نثق بقدرتكِ على مضاعفة نتيجتكِ بعد مراجعة هادئة للدرس.';
    return 'شكراً لمشاركتكِ الجميلة؛ هذه المحاولة دليل لمعرفة ما يحتاج لمراجعة، ومع المتابعة ستصلين للقمة بإذن الله.';
  }

  if (pct >= 95) return isKids
    ? 'ما شاء الله يا بطلنا المبدع! نجم متألق وإتقان رائع يبعث على الفخر، بارك الله فيك.'
    : 'ما شاء الله! همّة عالية وإتقان راسخ يبعث على الفخر، نفع الله بك وبعلمك.';
  if (pct >= 85) return isKids
    ? 'أحسنت يا شبل التفوق! أداء ممتاز ومثابرة جميلة، واصل تألّقك الرائع.'
    : 'أداء ممتاز يدل على فهم متين ومثابرة طيبة، بارك الله فيك ووفقك للمزيد.';
  if (pct >= 75) return 'أداء جيد جداً ومبشّر؛ بمراجعة هادئة للنقاط القليلة المتبقية تصل للامتياز بإذن الله.';
  if (pct >= 60) return 'نتيجة مقبولة كبداية طيبة؛ خصّص وقتاً لمراجعة فقرات الدرس لترتقي بمستواك القادم.';
  if (pct >= 50) return 'خطوة أولى طيبة نحو التمكّن؛ نثق بقدرتك على مضاعفة نتيجتك بعد مراجعة هادئة للدرس.';
  return 'شكراً لمشاركتك؛ هذه المحاولة دليل لمعرفة ما يحتاج لمراجعة، ومع المتابعة ستصل للقمة بإذن الله.';
}

function drawMiniQrSeal(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number): void {
  try {
    const mat = buildQrMatrix(text), N = mat.length;
    const cell = Math.floor((size - 12) / N);
    const pad = Math.floor((size - cell * N) / 2);
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, x, y, size, size, 10); ctx.fill();
    ctx.fillStyle = '#060B16';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (mat[r][c]) ctx.fillRect(x + pad + c * cell, y + pad + r * cell, cell, cell);
      }
    }
    ctx.restore();
  } catch (_) {}
}

export function drawPodiumCanvas(
  title: string,
  rows: StudentResult[],
  pageIdx: number,
  ratioStr: string,
  scale = 1.5,
  mime: 'image/png' | 'image/jpeg' = 'image/png'
): { dataUrl: string; W: number; H: number; totalPages: number } {
  const is45 = ratioStr === '4:5';
  const W = 1080, H = is45 ? 1350 : 1080;
  const cv = document.createElement('canvas');
  cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const ctx = cv.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.save(); ctx.scale(scale, scale);
  const fam = 'Cairo, Tahoma, sans-serif';

  const pageSz = 8;
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSz));
  const g = ctx.createRadialGradient(W / 2, 180, 20, W / 2, H / 2, H * 0.85);
  g.addColorStop(0, '#1B3464'); g.addColorStop(0.5, '#091326'); g.addColorStop(1, '#040812');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (appState.awardBgImg) drawBgPhotoCover(ctx, appState.awardBgImg, W, H, 0.68);
  drawSpotlightAndHorizon(ctx, W, H, '#F5C451');
  ctx.strokeStyle = 'rgba(245,196,81,0.45)'; ctx.lineWidth = 2.5;
  roundRect(ctx, 26, 26, W - 52, H - 52, 30); ctx.stroke();

  ctx.direction = 'rtl'; ctx.textAlign = 'center';
  ctx.fillStyle = '#FDE68A'; ctx.font = '800 20px ' + fam;
  ctx.fillText(appState.settings.schoolName + ' • لوحة الشرف المعتمدة', W / 2, 86);
  const tFs = fitFontSize(ctx, title, W - 140, 38, 22, 900, fam);
  ctx.fillStyle = '#FFFFFF'; ctx.font = '900 ' + tFs + 'px ' + fam;
  ctx.fillText(title, W / 2, 138);

  const startIdx = pageIdx * pageSz;
  let listY = 190;
  if (pageIdx === 0 && rows.length >= 3) {
    const pedBase = is45 ? 580 : 510;
    const cols = [
      { r: rows[1], rank: '2', x: W - 56 - 308, h: 145, c1: '#CBD5E1', bg: 'rgba(203,213,225,0.20)' },
      { r: rows[0], rank: '1', x: 386,          h: 192, c1: '#F5C451', bg: 'rgba(245,196,81,0.30)' },
      { r: rows[2], rank: '3', x: 56,           h: 120, c1: '#FB923C', bg: 'rgba(251,146,60,0.22)' }
    ];
    cols.forEach((c) => {
      const cx = c.x + 154, py = pedBase - c.h;
      ctx.fillStyle = c.c1; ctx.beginPath(); ctx.arc(cx, py - 88, c.rank === '1' ? 40 : 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#060B16'; ctx.font = '900 30px ' + fam; ctx.fillText(c.rank, cx, py - 77);
      const nFs = fitFontSize(ctx, c.r.studentName, 290, 21, 15, 900, fam);
      ctx.fillStyle = c.rank === '1' ? '#FDE68A' : '#FFFFFF'; ctx.font = '900 ' + nFs + 'px ' + fam; ctx.fillText(c.r.studentName, cx, py - 24);
      ctx.fillStyle = c.bg; ctx.strokeStyle = c.c1; ctx.lineWidth = 2;
      roundRect(ctx, c.x, py, 308, c.h, 20); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 38px ' + fam; ctx.fillText(c.r.percentage + '%', cx, py + Math.round(c.h * 0.56));
      ctx.fillStyle = '#CBD5E1'; ctx.font = '700 16px ' + fam; ctx.fillText(c.r.score + '/' + c.r.totalPoints, cx, py + Math.round(c.h * 0.78));
    });
    listY = pedBase + 28;
  }

  const remRows = (pageIdx === 0 && rows.length >= 3) ? rows.slice(3, 8) : rows.slice(startIdx, startIdx + pageSz);
  const rowGap = 12;
  const rowH = Math.min(72, Math.floor((H - 120 - listY) / Math.max(1, remRows.length)) - rowGap);
  remRows.forEach((r, idx) => {
    const rankNum = (pageIdx === 0 && rows.length >= 3) ? (idx + 4) : (startIdx + idx + 1);
    const ry = listY + idx * (rowH + rowGap);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.4;
    roundRect(ctx, 56, ry, W - 112, rowH, 16); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'right'; ctx.fillStyle = '#FFFFFF'; ctx.font = '800 22px ' + fam;
    ctx.fillText(rankNum + '.  ' + String(r.studentName || '').slice(0, 28), W - 82, ry + Math.round(rowH * 0.62));
    ctx.textAlign = 'left'; ctx.fillStyle = '#FDE68A'; ctx.font = '900 24px ' + fam;
    ctx.fillText(r.percentage + '%', 82, ry + Math.round(rowH * 0.62));
  });

  ctx.textAlign = 'left'; ctx.fillStyle = '#F5C451'; ctx.font = '900 26px ' + fam; ctx.fillText(appState.settings.signature, 56, H - 36);
  ctx.textAlign = 'right'; ctx.fillStyle = '#94A3B8'; ctx.font = '700 18px ' + fam; ctx.fillText(appState.settings.schoolName, W - 56, H - 38);
  ctx.restore();
  const outW = cv.width, outH = cv.height;
  const dataUrl = mime === 'image/jpeg' ? cv.toDataURL('image/jpeg', 0.96) : cv.toDataURL('image/png');
  cv.width = 0; cv.height = 0;
  return { dataUrl, W: outW, H: outH, totalPages };
}

export function drawJourneyCanvas(
  studentName: string,
  history: StudentResult[],
  scale = 1.5,
  mime: 'image/png' | 'image/jpeg' = 'image/png'
): { dataUrl: string; W: number; H: number } {
  const W = 1080, H = 1080;
  const cv = document.createElement('canvas');
  cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const ctx = cv.getContext('2d')!;
  ctx.save(); ctx.scale(scale, scale);
  const fam = 'Cairo, Tahoma, sans-serif';
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#09152E'); g.addColorStop(1, '#050A16');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  drawSpotlightAndHorizon(ctx, W, H, '#38BDF8');
  ctx.strokeStyle = '#F5C451'; ctx.lineWidth = 3; roundRect(ctx, 28, 28, W - 56, H - 56, 30); ctx.stroke();

  ctx.direction = 'rtl'; ctx.textAlign = 'center';
  ctx.fillStyle = '#F5C451'; ctx.font = '900 30px ' + fam; ctx.fillText(appState.settings.schoolName + ' • مسار تطور الطالب', W / 2, 102);
  ctx.fillStyle = '#FFFFFF'; ctx.font = '900 44px ' + fam; ctx.fillText(studentName, W / 2, 168);

  const bx = 90, by = 230, bw = W - 180, bh = H - 410;
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; roundRect(ctx, bx, by, bw, bh, 24); ctx.fill();
  ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 5; ctx.beginPath();
  history.forEach((h, i) => {
    const px = bx + 70 + (history.length > 1 ? (i * (bw - 140) / (history.length - 1)) : (bw - 140) / 2);
    const py = by + bh - 70 - ((Number(h.percentage) || 0) / 100) * (bh - 140);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  history.forEach((h, i) => {
    const px = bx + 70 + (history.length > 1 ? (i * (bw - 140) / (history.length - 1)) : (bw - 140) / 2);
    const py = by + bh - 70 - ((Number(h.percentage) || 0) / 100) * (bh - 140);
    ctx.fillStyle = '#F5C451'; ctx.beginPath(); ctx.arc(px, py, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '900 22px ' + fam; ctx.fillText(h.percentage + '%', px, py - 20);
  });
  ctx.fillStyle = '#F5C451'; ctx.font = '900 26px ' + fam; ctx.fillText(appState.settings.signature, W / 2, H - 48);
  ctx.restore();
  const outW = cv.width, outH = cv.height;
  const dataUrl = mime === 'image/jpeg' ? cv.toDataURL('image/jpeg', 0.96) : cv.toDataURL('image/png');
  cv.width = 0; cv.height = 0;
  return { dataUrl, W: outW, H: outH };
}

interface CertPalette3D {
  bg0: string;
  bg1: string;
  bg2: string;
  isLight: boolean;
  frameOuter: string;
  frameInner: string;
  gold0: string;
  gold1: string;
  gold2: string;
  sanctuaryBg: string;
  sanctuaryBorder: string;
  titleInk: string;
  nameInk: string;
  bodyInk: string;
  mutedInk: string;
  pillBg: string;
  pillInk: string;
  spotlight: string;
  emeraldRibbon?: string;
}

function resolveLuxuryCertPalette(arch: AwardArchId, ecoPrint: boolean): CertPalette3D {
  if (ecoPrint) {
    return {
      bg0: '#FFFFFF', bg1: '#FFFFFF', bg2: '#F8FAFC', isLight: true,
      frameOuter: '#1E293B', frameInner: '#94A3B8',
      gold0: '#B45309', gold1: '#D97706', gold2: '#78350F',
      sanctuaryBg: '#FFFFFF', sanctuaryBorder: '#CBD5E1',
      titleInk: '#0F172A', nameInk: '#0F172A', bodyInk: '#1E293B', mutedInk: '#475569',
      pillBg: '#F1F5F9', pillInk: '#0F172A', spotlight: 'rgba(180,83,9,0.04)'
    };
  }
  const a = String(arch || 'royal_laurel');
  if (['emerald_islamic', 'andalus_geometric', 'damascus_jasmine_gold', 'gold_crest'].includes(a)) {
    return {
      bg0: '#0A5C44', bg1: '#063E2E', bg2: '#022118', isLight: false,
      frameOuter: '#F5C451', frameInner: 'rgba(245,196,81,0.52)',
      gold0: '#FFF7D6', gold1: '#F5C451', gold2: '#C58A24',
      sanctuaryBg: 'rgba(4, 34, 25, 0.72)', sanctuaryBorder: 'rgba(245,196,81,0.55)',
      titleInk: '#FFFFFF', nameInk: '#FEF08A', bodyInk: '#F1F5F9', mutedInk: '#A7F3D0',
      pillBg: 'rgba(245,196,81,0.16)', pillInk: '#FEF3C7', spotlight: 'rgba(245,196,81,0.22)'
    };
  }
  if (['harvard_diploma', 'harvard_a4_landscape', 'royal_marble_gold', 'academic_ivory_seal', 'minimal_nordic', 'sunset_crimson_royal'].includes(a)) {
    return {
      bg0: '#FFFDF9', bg1: '#F7F0E4', bg2: '#EAE0CE', isLight: true,
      frameOuter: '#6B0F1A', frameInner: '#C48F26',
      gold0: '#8A5A10', gold1: '#C8942E', gold2: '#5C3B06',
      sanctuaryBg: 'rgba(255, 255, 255, 0.90)', sanctuaryBorder: 'rgba(196, 143, 38, 0.55)',
      titleInk: '#5C0E1B', nameInk: '#5C0E1B', bodyInk: '#26170A', mutedInk: '#6B5340',
      pillBg: 'rgba(107, 15, 26, 0.08)', pillInk: '#5C0E1B', spotlight: 'rgba(217,119,6,0.11)'
    };
  }
  if (['sprout_garden', 'growth_sprout', 'kids_balloon_sky', 'kids_rainbow_star'].includes(a)) {
    return {
      bg0: '#FFFDF4', bg1: '#ECFDF5', bg2: '#FEF9C3', isLight: true,
      frameOuter: '#0F766E', frameInner: '#D97706',
      gold0: '#B45309', gold1: '#F59E0B', gold2: '#92400E',
      sanctuaryBg: 'rgba(255, 255, 255, 0.92)', sanctuaryBorder: 'rgba(15, 118, 110, 0.42)',
      titleInk: '#065F46', nameInk: '#9A3412', bodyInk: '#1E293B', mutedInk: '#475569',
      pillBg: 'rgba(22, 163, 74, 0.12)', pillInk: '#065F46', spotlight: 'rgba(245,158,11,0.16)'
    };
  }
  if (['girly_pearl_rose', 'girly_purple_stars', 'girly_floral_pastel', 'girly_butterfly_lilac'].includes(a)) {
    return {
      bg0: '#FFF9FB', bg1: '#FDF2F8', bg2: '#FCE7F3', isLight: true,
      frameOuter: '#9D174D', frameInner: '#D97706',
      gold0: '#9D174D', gold1: '#D97706', gold2: '#831843',
      sanctuaryBg: 'rgba(255, 255, 255, 0.92)', sanctuaryBorder: 'rgba(190, 24, 93, 0.36)',
      titleInk: '#831843', nameInk: '#9D174D', bodyInk: '#2D1722', mutedInk: '#6B4256',
      pillBg: 'rgba(190, 24, 93, 0.10)', pillInk: '#831843', spotlight: 'rgba(236,72,153,0.10)'
    };
  }
  if (['boyish_sport_blue', 'turkish_ottoman_blue', 'skill_badge'].includes(a)) {
    return {
      bg0: '#FFFDF9', bg1: '#FBF3E6', bg2: '#F2E3CA', isLight: true,
      frameOuter: '#8B3F0C', frameInner: '#D97706',
      gold0: '#8B3F0C', gold1: '#D97706', gold2: '#7C2D12',
      sanctuaryBg: 'rgba(255, 253, 249, 0.94)', sanctuaryBorder: 'rgba(180, 114, 42, 0.48)',
      titleInk: '#7C2D12', nameInk: '#8B3F0C', bodyInk: '#26170A', mutedInk: '#705338',
      pillBg: 'rgba(184, 90, 20, 0.11)', pillInk: '#7C2D12', spotlight: 'rgba(217,119,6,0.14)',
      emeraldRibbon: '#16A34A'
    };
  }
  return {
    bg0: '#17305C', bg1: '#0B1933', bg2: '#050B18', isLight: false,
    frameOuter: '#F5C451', frameInner: 'rgba(245,196,81,0.52)',
    gold0: '#FFF7D6', gold1: '#F5C451', gold2: '#C58A24',
    sanctuaryBg: 'rgba(9, 20, 42, 0.78)', sanctuaryBorder: 'rgba(245,196,81,0.54)',
    titleInk: '#FFFFFF', nameInk: '#FDE68A', bodyInk: '#F8FAFC', mutedInk: '#CBD5E1',
    pillBg: 'rgba(245,196,81,0.16)', pillInk: '#FEF3C7', spotlight: 'rgba(245,196,81,0.22)'
  };
}

function drawIslamicRosetteCorner(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.75;
  for (let k = 0; k < 2; k++) {
    ctx.rotate((k * Math.PI) / 4);
    ctx.strokeRect(-r * 0.65, -r * 0.65, r * 1.3, r * 1.3);
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLuxuryCrestSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, goldGrad: CanvasGradient, isLight: boolean): void {
  ctx.save();
  ctx.shadowColor = isLight ? 'rgba(120,62,16,0.22)' : 'rgba(245,196,81,0.38)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = goldGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = isLight ? '#FFFDF9' : '#0A1933';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 9, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = goldGrad;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 ' + Math.round(r * 0.95) + 'px sans-serif';
  ctx.fillText('★', cx, cy + 2);
  ctx.restore();
}

export function drawCertificateCanvas(
  target: StudentResult,
  arch: AwardArchId,
  ratioStr: string,
  scale = 1.5,
  mime: 'image/png' | 'image/jpeg' = 'image/png'
): { dataUrl: string; W: number; H: number } {
  const isLandscapeA4 = arch === 'harvard_a4_landscape' || ratioStr === 'a4_land';
  const is45 = !isLandscapeA4 && ratioStr === '4:5';
  const W = isLandscapeA4 ? 1500 : 1080;
  const H = isLandscapeA4 ? 1060 : (is45 ? 1350 : 1080);

  const cv = document.createElement('canvas');
  cv.width = Math.round(W * scale);
  cv.height = Math.round(H * scale);
  const ctx = cv.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.save();
  ctx.scale(scale, scale);

  const fam = 'Cairo, Tahoma, sans-serif';
  const amiri = 'Amiri, Cairo, serif';
  const pct = Math.max(0, Math.min(100, Number(target.percentage) || 0));
  const customNote = ($<HTMLInputElement>('aw-note')?.value) || '';
  const praise = calibratedPedagogicalPraise(pct, customNote, target.studentName, target.levelId);
  const pal = resolveLuxuryCertPalette(arch, Boolean(appState.awardEcoPrint));

  const gold = ctx.createLinearGradient(80, 0, W - 80, H);
  gold.addColorStop(0, pal.gold0);
  gold.addColorStop(0.5, pal.gold1);
  gold.addColorStop(1, pal.gold2);

  if (appState.awardBgImg && !appState.awardEcoPrint) {
    drawBgPhotoCover(ctx, appState.awardBgImg, W, H, 0.45);
  } else {
    const bgG = ctx.createRadialGradient(W / 2, H * 0.16, 30, W / 2, H * 0.52, Math.max(W, H) * 0.85);
    bgG.addColorStop(0, pal.bg0);
    bgG.addColorStop(0.58, pal.bg1);
    bgG.addColorStop(1, pal.bg2);
    ctx.fillStyle = bgG;
    ctx.fillRect(0, 0, W, H);
  }

  if (!appState.awardEcoPrint) {
    const spot = ctx.createRadialGradient(W / 2, 120, 10, W / 2, 140, W * 0.52);
    spot.addColorStop(0, pal.spotlight);
    spot.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.strokeStyle = pal.frameOuter;
  ctx.lineWidth = pal.isLight ? 4.5 : 3;
  roundRect(ctx, 26, 26, W - 52, H - 52, 28);
  ctx.stroke();

  ctx.strokeStyle = pal.frameInner;
  ctx.lineWidth = 1.6;
  roundRect(ctx, 40, 40, W - 80, H - 80, 20);
  ctx.stroke();

  if (pal.emeraldRibbon) {
    ctx.fillStyle = pal.emeraldRibbon;
    roundRect(ctx, 84, 40, W - 168, 6, 3);
    ctx.fill();
  }

  if (!appState.awardEcoPrint) {
    const cornerCol = pal.isLight ? pal.frameInner : pal.gold1;
    drawIslamicRosetteCorner(ctx, 68, 68, 18, cornerCol);
    drawIslamicRosetteCorner(ctx, W - 68, 68, 18, cornerCol);
    drawIslamicRosetteCorner(ctx, 68, H - 68, 18, cornerCol);
    drawIslamicRosetteCorner(ctx, W - 68, H - 68, 18, cornerCol);
  }

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (appState.cachedLogoImg) {
    ctx.save();
    roundRect(ctx, W / 2 - 36, 56, 72, 72, 18);
    ctx.clip();
    ctx.drawImage(appState.cachedLogoImg, W / 2 - 36, 56, 72, 72);
    ctx.restore();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2.4;
    roundRect(ctx, W / 2 - 36, 56, 72, 72, 18);
    ctx.stroke();
  } else {
    drawLuxuryCrestSeal(ctx, W / 2, 92, 34, gold, pal.isLight);
  }

  ctx.fillStyle = pal.titleInk;
  ctx.font = '700 40px ' + amiri;
  ctx.fillText(appState.settings.schoolName || 'مدرسة التوحيد', W / 2, 156, W - 260);

  ctx.fillStyle = pal.mutedInk;
  ctx.font = '800 18px ' + fam;
  const subLabel = appState.awardHideMeta
    ? 'بطاقة تكريم وتشجيع تربوية'
    : (isLandscapeA4 ? 'شهادة تفوّق وامتياز رسمية معتمدة للطباعة (A4)' : 'شهادة تفوّق وامتياز أكاديمي معتمدة • 2027');
  ctx.fillText(subLabel, W / 2, 192, W - 260);

  ctx.strokeStyle = pal.frameInner;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 170, 214);
  ctx.lineTo(W / 2 + 170, 214);
  ctx.stroke();

  if (appState.settings.showQrVerifyOnCert && !appState.awardHideMeta) {
    const verifyPayload = 'TW27|' + (target.submissionId || 'CERT') + '|' + pct + '%|' + (target.examId || 'EX');
    drawMiniQrSeal(ctx, verifyPayload, 102, 56, 70);
  }

  const boxX = isLandscapeA4 ? 114 : 74;
  const boxY = is45 ? 236 : 230;
  const footY = H - 76;
  const boxH = Math.max(460, footY - 46 - boxY);

  if (!appState.awardEcoPrint) {
    ctx.save();
    ctx.shadowColor = pal.isLight ? 'rgba(120,62,16,0.10)' : 'rgba(0,0,0,0.42)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = pal.sanctuaryBg;
    roundRect(ctx, boxX, boxY, W - boxX * 2, boxH, 30);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = pal.sanctuaryBg;
    roundRect(ctx, boxX, boxY, W - boxX * 2, boxH, 30);
    ctx.fill();
  }
  ctx.strokeStyle = pal.sanctuaryBorder;
  ctx.lineWidth = 2;
  roundRect(ctx, boxX, boxY, W - boxX * 2, boxH, 30);
  ctx.stroke();

  const ringR = is45 ? 82 : (isLandscapeA4 ? 64 : 70);
  const ringY = boxY + ringR + (is45 ? 52 : 36);

  ctx.save();
  ctx.shadowColor = pal.isLight ? 'rgba(180,83,9,0.22)' : 'rgba(245,196,81,0.34)';
  ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.arc(W / 2, ringY, ringR + 8, 0, Math.PI * 2);
  ctx.fillStyle = pal.isLight ? 'rgba(217,119,6,0.07)' : 'rgba(245,196,81,0.09)';
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(W / 2, ringY, ringR, 0, Math.PI * 2);
  ctx.strokeStyle = pal.isLight ? 'rgba(148,163,184,0.28)' : 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(W / 2, ringY, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (pct / 100));
  ctx.strokeStyle = gold;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.fillStyle = pal.titleInk;
  ctx.font = '900 ' + (appState.awardHideScore ? 26 : 38) + 'px ' + fam;
  ctx.fillText(appState.awardHideScore ? (target.gradeLabel || 'متميز') : (pct + '%'), W / 2, ringY + 2);

  const introY = ringY + ringR + (is45 ? 48 : 34);
  ctx.fillStyle = pal.mutedInk;
  ctx.font = '700 18px ' + fam;
  ctx.fillText('تُمنح هذه الشهادة تقديراً للجهد المخلص والأداء المتميّز إلى:', W / 2, introY, W - boxX * 2 - 80);

  const nameY = introY + (is45 ? 58 : 48);
  const nFs = fitFontSize(ctx, target.studentName || '', W - boxX * 2 - 90, 56, 30, 900, amiri);
  ctx.fillStyle = pal.nameInk;
  ctx.font = '700 ' + nFs + 'px ' + amiri;
  ctx.fillText(target.studentName || 'الطالب المتميّز', W / 2, nameY, W - boxX * 2 - 90);

  ctx.strokeStyle = gold;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 120, nameY + 34);
  ctx.lineTo(W / 2 + 120, nameY + 34);
  ctx.stroke();

  const examY = nameY + (is45 ? 74 : 62);
  const eFs = fitFontSize(ctx, target.examTitle || '', W - boxX * 2 - 90, 26, 18, 800, fam);
  ctx.fillStyle = pal.bodyInk;
  ctx.font = '800 ' + eFs + 'px ' + fam;
  ctx.fillText(target.examTitle || 'اختبار مدرسة التوحيد', W / 2, examY, W - boxX * 2 - 90);

  const pillY = examY + (is45 ? 36 : 26);
  const infoStr = (appState.awardHideScore ? '' : ('الدرجة: ' + target.score + ' / ' + target.totalPoints + '  •  ')) + (target.gradeLabel || 'ممتاز بامتياز');
  const pillW = Math.min(W - boxX * 2 - 110, 560);
  ctx.fillStyle = pal.pillBg;
  roundRect(ctx, W / 2 - pillW / 2, pillY, pillW, 46, 23);
  ctx.fill();
  ctx.strokeStyle = pal.sanctuaryBorder;
  ctx.lineWidth = 1.2;
  roundRect(ctx, W / 2 - pillW / 2, pillY, pillW, 46, 23);
  ctx.stroke();
  ctx.fillStyle = pal.pillInk;
  ctx.font = '800 20px ' + fam;
  ctx.fillText(infoStr, W / 2, pillY + 24, pillW - 30);

  const praiseY = pillY + (is45 ? 88 : 74);
  drawWrappedRtl(ctx, praise, W / 2, praiseY, W - boxX * 2 - 110, 22, 36, pal.bodyInk, 'center', 700, 3, fam);

  const starCnt = pct >= 95 ? 5 : (pct >= 85 ? 4 : (pct >= 70 ? 3 : 2));
  ctx.fillStyle = pal.gold1;
  ctx.font = '900 30px sans-serif';
  ctx.fillText('★  '.repeat(starCnt).trim(), W / 2, boxY + boxH - 36);

  ctx.strokeStyle = pal.frameInner;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(96, footY - 26);
  ctx.lineTo(W - 96, footY - 26);
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = pal.mutedInk;
  ctx.font = '700 18px ' + fam;
  ctx.fillText(formatDualDate(), W - 102, footY);

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.isLight ? pal.titleInk : pal.gold1;
  ctx.font = '700 28px ' + amiri;
  ctx.fillText(appState.settings.signature || 'جمال خالد قطريب', 102, footY);

  ctx.restore();
  const outW = cv.width, outH = cv.height;
  const dataUrl = mime === 'image/jpeg' ? cv.toDataURL('image/jpeg', 0.94) : cv.toDataURL('image/png');
  cv.width = 0;
  cv.height = 0;
  return { dataUrl, W: outW, H: outH };
}
