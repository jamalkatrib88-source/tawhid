import { appState, $ } from '../core/state';
import { buildQrMatrix } from '../core/crypto-qr';
import type { AwardArchId, StudentResult } from '../core/types';
import { drawBgPhotoCover, drawSpotlightAndHorizon, drawVectorShield, drawWrappedRtl, fitFontSize, roundRect } from '../studio/renderer';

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

export function calibratedPedagogicalPraise(pct: number, customNote?: string): string {
  if (customNote && customNote.trim()) return customNote.trim();
  if (pct >= 95) return 'ما شاء الله! همّة عالية وإتقان راسخ يبعث على الفخر، نفع الله بك وبعلمك.';
  if (pct >= 85) return 'أداء ممتاز يدل على فهم متين ومثابرة طيبة، بارك الله فيك ووفقك للمزيد.';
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

export function drawCertificateCanvas(
  target: StudentResult,
  arch: AwardArchId,
  ratioStr: string,
  scale = 1.5,
  mime: 'image/png' | 'image/jpeg' = 'image/png'
): { dataUrl: string; W: number; H: number } {
  const isLandscapeA4 = arch === 'harvard_a4_landscape';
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
  const praise = calibratedPedagogicalPraise(pct, customNote);
  const isIvory = arch === 'harvard_diploma' || isLandscapeA4;
  const isSprout = arch === 'sprout_garden';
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
  ctx.fillStyle = txtCol; ctx.font = '900 36px ' + fam; ctx.fillText(appState.settings.schoolName, W / 2, 166);
  ctx.fillStyle = (isLight && !appState.awardBgImg) ? '#9B6E18' : '#7DD3FC'; ctx.font = '800 18px ' + fam;
  ctx.fillText(isLandscapeA4 ? 'شهادة تفوّق وامتياز رسمية معتمدة للطباعة (A4)' : 'شهادة تفوّق وامتياز أكاديمي معتمدة • 2027', W / 2, 198);

  const boxY = is45 ? 242 : 226;
  const boxH = is45 ? 820 : (isLandscapeA4 ? 610 : 650);
  const boxX = isLandscapeA4 ? 110 : 76;
  ctx.fillStyle = (isLight && !appState.awardBgImg) ? 'rgba(255,255,255,0.85)' : 'rgba(13, 24, 48, 0.74)';
  ctx.strokeStyle = gold; ctx.lineWidth = 2.4;
  roundRect(ctx, boxX, boxY, W - boxX * 2, boxH, 32); ctx.fill(); ctx.stroke();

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

  // Verification QR Seal (bottom center) + Dual Date (bottom right) + Handwritten Signature (bottom left)
  if (appState.settings.showQrVerifyOnCert) {
    const verifyPayload = 'TW27|' + (target.submissionId || 'CERT') + '|' + pct + '%|' + (target.examId || 'EX');
    drawMiniQrSeal(ctx, verifyPayload, W / 2 - 44, H - 144, 88);
  }
  ctx.textAlign = 'right'; ctx.fillStyle = subCol; ctx.font = '700 17px ' + fam;
  ctx.fillText(formatDualDate(), W - 64, H - 46);

  if (appState.cachedSigImg) {
    ctx.drawImage(appState.cachedSigImg, 64, H - 94, 175, 48);
  }
  ctx.textAlign = 'left'; ctx.fillStyle = (isIvory && !appState.awardBgImg) ? '#5C0E1B' : '#F5C451';
  ctx.font = '900 26px ' + fam; ctx.fillText(appState.settings.signature, 64, H - 38);

  if (appState.cachedLogoImg) {
    ctx.save(); roundRect(ctx, W - 134, 54, 70, 70, 16); ctx.clip();
    ctx.drawImage(appState.cachedLogoImg, W - 134, 54, 70, 70); ctx.restore();
  }

  ctx.restore();
  return {
    dataUrl: mime === 'image/jpeg' ? cv.toDataURL('image/jpeg', 0.96) : cv.toDataURL('image/png'),
    W: cv.width,
    H: cv.height
  };
}
