import { appState, $, normAr } from '../core/state';
import { buildQrMatrix } from '../core/crypto-qr';
import type { AwardArchId, StudentResult } from '../core/types';
import { drawBgPhotoCover, drawSpotlightAndHorizon, drawVectorShield, drawWrappedRtl, fitFontSize, roundRect } from '../studio/renderer';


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
  cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const ctx = cv.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.save(); ctx.scale(scale, scale);

  const fam = 'Cairo, Tahoma, sans-serif';
  const pct = Math.max(0, Math.min(100, Number(target.percentage) || 0));
  const customNote = ($<HTMLInputElement>('aw-note')?.value) || '';
  const praise = calibratedPedagogicalPraise(pct, customNote, target.studentName, target.levelId);
  const isIvory = arch === 'harvard_diploma' || isLandscapeA4 || arch === 'royal_marble_gold' || arch === 'academic_ivory_seal' || arch === 'minimal_nordic' || arch === 'girly_pearl_rose' || arch === 'girly_purple_stars' || arch === 'girly_floral_pastel' || arch === 'boyish_sport_blue' || arch === 'skill_badge' || arch === 'damascus_jasmine_gold' || arch === 'turkish_ottoman_blue' || arch === 'sunset_crimson_royal' || arch === 'kids_balloon_sky' || arch === 'kids_rainbow_star' || arch === 'girly_butterfly_lilac' || appState.awardEcoPrint;
  const isSprout = arch === 'sprout_garden' || arch === 'growth_sprout';
  const isLight = isIvory || isSprout;

  const gold = ctx.createLinearGradient(80, 0, W - 80, H);
  if (isLight) { gold.addColorStop(0, '#784F0B'); gold.addColorStop(0.5, '#C48F26'); gold.addColorStop(1, '#5C3B06'); }
  else { gold.addColorStop(0, '#FFF5CC'); gold.addColorStop(0.5, '#F5C451'); gold.addColorStop(1, '#C8942E'); }

  if (appState.awardBgImg) {
    drawBgPhotoCover(ctx, appState.awardBgImg, W, H, 0.56);
  } else if (isIvory) {
    const g = ctx.createRadialGradient(W / 2, H * 0.28, 30, W / 2, H / 2, Math.max(W, H) * 0.8);
    g.addColorStop(0, '#FFFDF8'); g.addColorStop(0.6, '#F5EFE2'); g.addColorStop(1, '#E6DBC6');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else if (isSprout) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#ECFDF5'); g.addColorStop(0.5, '#FEF9C3'); g.addColorStop(1, '#E0F2FE');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else {
    const g = ctx.createRadialGradient(W / 2, H * 0.14, 20, W / 2, H / 2, Math.max(W, H) * 0.85);
    g.addColorStop(0, arch === 'titanium_medallion' ? '#1E2436' : '#16356C');
    g.addColorStop(0.55, '#081226'); g.addColorStop(1, '#040812');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  if (!isLight) drawSpotlightAndHorizon(ctx, W, H, arch === 'crystal_slab' ? '#E879F9' : '#F5C451');

  const txtCol = (isLight && !appState.awardBgImg) ? (isIvory ? '#5C0E1B' : '#064E3B') : '#FFFFFF';
  const subCol = (isLight && !appState.awardBgImg) ? '#5A4A3E' : '#CBD5E1';

  ctx.strokeStyle = (isIvory && !appState.awardBgImg) ? '#5C0E1B' : gold;
  ctx.lineWidth = isIvory ? 5 : 2.6;
  roundRect(ctx, 28, 28, W - 56, H - 56, 30); ctx.stroke();
  ctx.strokeStyle = gold; ctx.lineWidth = 1.4;
  roundRect(ctx, 42, 42, W - 84, H - 84, 22); ctx.stroke();

  ctx.direction = 'rtl'; ctx.textAlign = 'center';
  drawVectorShield(ctx, W / 2, 92, 30, (isIvory && !appState.awardBgImg) ? '#5C0E1B' : 'rgba(245,196,81,0.16)', gold);
  ctx.fillStyle = (isIvory && !appState.awardBgImg) ? '#FDE68A' : '#F5C451';
  ctx.font = '900 24px sans-serif'; ctx.fillText('★', W / 2, 100);
  ctx.fillStyle = txtCol; ctx.font = '900 36px ' + fam; ctx.fillText(appState.settings.schoolName, W / 2, 166);
  ctx.fillStyle = (isLight && !appState.awardBgImg) ? '#9B6E18' : '#7DD3FC'; ctx.font = '800 18px ' + fam;
  ctx.fillText(isLandscapeA4 ? 'شهادة تفوّق وامتياز رسمية معتمدة للطباعة (A4)' : 'شهادة تفوّق وامتياز أكاديمي معتمدة • 2027', W / 2, 198);

  const boxY = is45 ? 236 : 218;
  const boxH = is45 ? 920 : (isLandscapeA4 ? 660 : 695);
  const boxX = isLandscapeA4 ? 104 : 74;
  if (appState.awardBgImg) {
    // HYBRID AWARD MODE: Soft cinematic translucent veil — preserves 3D AI art beauty with 100% crisp Arabic contrast!
    ctx.fillStyle = 'rgba(7, 16, 32, 0.48)';
    roundRect(ctx, boxX, boxY, W - boxX * 2, boxH, 34);
    ctx.fill();
  } else {
    ctx.fillStyle = isLight ? 'rgba(255,255,255,0.85)' : 'rgba(13, 24, 48, 0.74)';
    ctx.strokeStyle = gold; ctx.lineWidth = 2.4;
    roundRect(ctx, boxX, boxY, W - boxX * 2, boxH, 32); ctx.fill(); ctx.stroke();
  }

  const ringY = boxY + (is45 ? 136 : 108), ringR = is45 ? 84 : 70;
  ctx.beginPath(); ctx.arc(W / 2, ringY, ringR, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 10; ctx.stroke();
  ctx.beginPath(); ctx.arc(W / 2, ringY, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (pct / 100));
  ctx.strokeStyle = arch === 'crystal_slab' ? '#38BDF8' : gold; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.stroke();
  ctx.fillStyle = txtCol; ctx.font = '900 ' + (appState.awardHideScore ? 26 : 38) + 'px ' + fam;
  ctx.fillText(appState.awardHideScore ? (target.gradeLabel || 'متميز') : (pct + '%'), W / 2, ringY + 12);

  const nameY = ringY + ringR + (is45 ? 84 : 66);
  const nFs = fitFontSize(ctx, target.studentName || '', W - boxX * 2 - 80, 56, 30, 900, fam);
  ctx.fillStyle = (isIvory && !appState.awardBgImg) ? '#5C0E1B' : (isSprout && !appState.awardBgImg ? '#064E3B' : '#FDE68A');
  ctx.font = '900 ' + nFs + 'px ' + fam; ctx.fillText(target.studentName || '', W / 2, nameY);

  const examY = nameY + (is45 ? 60 : 46);
  const eFs = fitFontSize(ctx, target.examTitle || '', W - boxX * 2 - 80, 26, 18, 800, fam);
  ctx.fillStyle = txtCol; ctx.font = '800 ' + eFs + 'px ' + fam; ctx.fillText(target.examTitle || '', W / 2, examY);

  const infoY = examY + 34;
  const infoStr = (appState.awardHideScore ? '' : ('الدرجة: ' + target.score + '/' + target.totalPoints + '  •  ')) + (target.gradeLabel || '');
  ctx.fillStyle = (isLight && !appState.awardBgImg) ? 'rgba(184,134,40,0.12)' : 'rgba(255,255,255,0.08)';
  roundRect(ctx, boxX + 70, infoY, W - (boxX + 70) * 2, 48, 14); ctx.fill();
  ctx.fillStyle = txtCol; ctx.font = '800 20px ' + fam; ctx.fillText(infoStr, W / 2, infoY + 31);

  drawWrappedRtl(ctx, praise, W / 2, infoY + 86, W - boxX * 2 - 110, 23, 36, subCol, 'center', 700, 3, fam);
  const starCnt = pct >= 95 ? 5 : (pct >= 85 ? 4 : (pct >= 70 ? 3 : 2));
  ctx.fillStyle = '#F5C451'; ctx.font = '900 30px sans-serif';
  ctx.fillText('★ '.repeat(starCnt).trim(), W / 2, boxY + boxH - 44);

  if (appState.settings.showQrVerifyOnCert && !appState.awardHideMeta) {
    const verifyPayload = 'TW27|' + (target.submissionId || 'CERT') + '|' + pct + '%|' + (target.examId || 'EX');
    drawMiniQrSeal(ctx, verifyPayload, 56, 52, 74);
  }
  const footY = H - 78;
  ctx.strokeStyle = isLight ? 'rgba(180,114,42,0.28)' : 'rgba(245,196,81,0.26)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(74, footY - 30); ctx.lineTo(W - 74, footY - 30); ctx.stroke();

  ctx.textAlign = 'right'; ctx.fillStyle = subCol; ctx.font = '700 18px ' + fam;
  ctx.fillText(formatDualDate(), W - 78, footY);

  if (appState.cachedSigImg) {
    ctx.drawImage(appState.cachedSigImg, 78, footY - 56, 170, 44);
  }
  ctx.textAlign = 'left'; ctx.fillStyle = (isIvory && !appState.awardBgImg) ? '#5C0E1B' : '#F5C451';
  ctx.font = '900 26px Amiri, ' + fam; ctx.fillText(appState.settings.signature, 78, footY + 2);

  if (appState.cachedLogoImg) {
    ctx.save(); roundRect(ctx, W - 134, 54, 70, 70, 16); ctx.clip();
    ctx.drawImage(appState.cachedLogoImg, W - 134, 54, 70, 70); ctx.restore();
  }

  ctx.restore();
  const outW = cv.width, outH = cv.height;
  const dataUrl = mime === 'image/jpeg' ? cv.toDataURL('image/jpeg', 0.96) : cv.toDataURL('image/png');
  cv.width = 0; cv.height = 0;
  return { dataUrl, W: outW, H: outH };
}
