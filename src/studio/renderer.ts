import { appState, $ } from '../core/state';
import type { PosterBlock } from '../core/types';
import { computeAdaptiveGrid, dimsForRatio, type CardRect } from './layout-engine';

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rad = Math.max(0, Math.min(r || 0, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y); ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad); ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h); ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad); ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y); ctx.closePath();
}

export function drawVectorShield(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, fillCol: string, strokeCol: string | CanvasGradient): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.82, cy - r * 0.58);
  ctx.lineTo(cx + r * 0.82, cy + r * 0.08);
  ctx.quadraticCurveTo(cx + r * 0.82, cy + r * 0.72, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.82, cy + r * 0.72, cx - r * 0.82, cy + r * 0.08);
  ctx.lineTo(cx - r * 0.82, cy - r * 0.58);
  ctx.closePath();
  if (fillCol) { ctx.fillStyle = fillCol; ctx.fill(); }
  if (strokeCol) { ctx.strokeStyle = strokeCol; ctx.lineWidth = 2.6; ctx.stroke(); }
  ctx.restore();
}

export function drawSpotlightAndHorizon(ctx: CanvasRenderingContext2D, W: number, H: number, horizonCol: string): void {
  ctx.save();
  const topCone = ctx.createRadialGradient(W * 0.5, 0, 20, W * 0.5, H * 0.22, W * 0.62);
  topCone.addColorStop(0, 'rgba(96, 165, 250, 0.25)');
  topCone.addColorStop(0.55, 'rgba(30, 64, 175, 0.08)');
  topCone.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = topCone; ctx.fillRect(0, 0, W, H);

  const hy = H - 72;
  const hg = ctx.createLinearGradient(0, hy, W, hy);
  hg.addColorStop(0, 'rgba(232,121,249,0)');
  hg.addColorStop(0.25, horizonCol);
  hg.addColorStop(0.5, '#FFFFFF');
  hg.addColorStop(0.75, horizonCol);
  hg.addColorStop(1, 'rgba(232,121,249,0)');
  ctx.strokeStyle = hg; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(40, hy); ctx.lineTo(W - 40, hy); ctx.stroke();
  ctx.restore();
}

export function drawBgPhotoCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, W: number, H: number, scrimAlpha: number): void {
  const sc = Math.max(W / img.width, H / img.height);
  const dw = img.width * sc, dh = img.height * sc;
  ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  ctx.fillStyle = 'rgba(5, 10, 22, ' + scrimAlpha + ')';
  ctx.fillRect(0, 0, W, H);
}

export function activeFontFam(): string {
  const f = ($<HTMLSelectElement>('st-font')?.value) || 'Cairo';
  return f + ', Cairo, Tahoma, sans-serif';
}

export function fitFontSize(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxSz: number, minSz: number, weight: number, fam?: string): number {
  const ff = fam || activeFontFam();
  let s = maxSz;
  ctx.font = weight + ' ' + s + 'px ' + ff;
  while (s > minSz && ctx.measureText(String(text || '')).width > maxW) {
    s -= 2; ctx.font = weight + ' ' + s + 'px ' + ff;
  }
  return s;
}

export function wrapRtlLines(ctx: CanvasRenderingContext2D, rawText: string, maxW: number, fontSize: number, weight: number, fam?: string): string[] {
  const ff = fam || activeFontFam();
  const words = String(rawText || '').replace(/\*\*/g, '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  ctx.font = weight + ' ' + fontSize + 'px ' + ff;
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? (cur + ' ' + w) : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function drawWrappedRtl(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  x: number,
  y: number,
  maxW: number,
  fontSize: number,
  lineH: number,
  color: string,
  align: CanvasTextAlign,
  weight: number,
  maxLines?: number,
  fam?: string
): number {
  const ff = fam || activeFontFam();
  const lines = wrapRtlLines(ctx, rawText, maxW, fontSize, weight, ff);
  const cap = maxLines && lines.length > maxLines ? maxLines : lines.length;
  ctx.save();
  ctx.direction = 'rtl'; ctx.textAlign = align; ctx.fillStyle = color;
  ctx.font = weight + ' ' + fontSize + 'px ' + ff;
  let cy = y;
  for (let i = 0; i < cap; i++) {
    let ln = lines[i];
    if (maxLines && i === cap - 1 && lines.length > maxLines) ln = ln.replace(/\s*\S*$/, '') + '...';
    ctx.fillText(ln, x, cy);
    cy += lineH;
  }
  ctx.restore();
  return cy;
}

export async function ensureFontsLoaded(): Promise<void> {
  try {
    if (document.fonts) {
      await Promise.all([document.fonts.load('700 28px Cairo'), document.fonts.load('900 44px Cairo'), document.fonts.ready]);
    }
  } catch (_) {}
}

export function renderPosterCanvas(slideIdx: number, scale = 1.5, mime: 'image/png' | 'image/jpeg' = 'image/png', quality = 0.96): { dataUrl: string; W: number; H: number } {
  const sl = appState.studioSlides[slideIdx];
  if (!sl) return { dataUrl: '', W: 1080, H: 1080 };
  const ratio = ($<HTMLSelectElement>('st-ratio')?.value) || '1:1';
  const { W, H } = dimsForRatio(ratio);
  const cv = document.createElement('canvas');
  cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const ctx = cv.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
  ctx.save(); ctx.scale(scale, scale);

  const arch = appState.studioArch || 'cobalt_2027';
  const isLight = arch === 'harvard_folio';
  const total = appState.studioSlides.length;
  const scrim = Number($<HTMLSelectElement>('st-scrim')?.value || 0.7);
  const fam = activeFontFam();
  const blocks = Array.isArray(sl.blocks) ? sl.blocks.slice(0, 10) : [];
  const fScale = sl.fontScale || 1;
  const offX = sl.offsetX || 0, offY = sl.offsetY || 0;

  const dynAccent = appState.extractedPalette?.accent || '#F5C451';
  const dynPrimary = appState.extractedPalette?.primary || '#38BDF8';
  const accList = isLight ? ['#6B0F1A', '#9B6E18', '#6B0F1A', '#9B6E18'] : [dynPrimary, dynAccent, '#A78BFA', '#34D399'];

  if (appState.studioBgImg) {
    drawBgPhotoCover(ctx, appState.studioBgImg, W, H, scrim);
  } else if (isLight) {
    const g = ctx.createRadialGradient(W * 0.5, H * 0.15, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.9);
    g.addColorStop(0, '#FFFDF8'); g.addColorStop(0.6, '#F5EFE2'); g.addColorStop(1, '#E8DEC9');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else {
    const g = ctx.createRadialGradient(W * 0.78, H * 0.12, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.9);
    g.addColorStop(0, arch === 'timeline_arc' ? '#0C352E' : (arch === 'pyramid_hierarchy' ? '#241840' : '#163570'));
    g.addColorStop(0.55, '#081226'); g.addColorStop(1, '#040812');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (!isLight) drawSpotlightAndHorizon(ctx, W, H, arch === 'timeline_arc' ? '#10B981' : (arch === 'editorial_bento' ? '#F5C451' : '#E879F9'));

  const txtCol = isLight ? '#1B1612' : '#FFFFFF';
  const subCol = isLight ? '#645447' : '#CBD5E1';
  const goldSolid = isLight ? '#6B0F1A' : dynAccent;

  ctx.strokeStyle = isLight ? '#6B0F1A' : 'rgba(245,196,81,0.42)';
  ctx.lineWidth = isLight ? 4 : 1.8;
  roundRect(ctx, 24, 24, W - 48, H - 48, 28); ctx.stroke();

  const padX = 56, inW = W - padX * 2;
  drawVectorShield(ctx, W - 74, 72, 20, isLight ? '#6B0F1A' : 'rgba(245,196,81,0.18)', goldSolid);
  ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.fillStyle = txtCol;
  ctx.font = '900 22px ' + fam; ctx.fillText(appState.settings.schoolName, W - 106, 79);

  if (total > 1) {
    const pillTxt = (slideIdx + 1) + ' من ' + total;
    ctx.font = '900 18px ' + fam;
    const pw = Math.max(110, Math.ceil(ctx.measureText(pillTxt).width) + 32);
    ctx.fillStyle = goldSolid; roundRect(ctx, padX, 53, pw, 36, 18); ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = isLight ? '#FFFFFF' : '#050912';
    ctx.fillText(pillTxt, padX + pw / 2, 78);
  } else {
    ctx.direction = 'ltr'; ctx.textAlign = 'left'; ctx.fillStyle = txtCol;
    ctx.font = '900 20px ' + fam; ctx.fillText('20', padX + 2, 69); ctx.fillText('27', padX + 2, 90);
    ctx.direction = 'rtl';
  }

  const contentBot = H - 84;
  ctx.save();
  ctx.translate(offX, offY);

  if (sl.layout === 'cover') {
    const cH = Math.min(contentBot - 160, 560), cY = 128 + Math.round((contentBot - 128 - cH) / 2);
    ctx.fillStyle = isLight ? 'rgba(255,255,255,0.92)' : 'rgba(13,22,42,0.84)';
    ctx.strokeStyle = goldSolid; ctx.lineWidth = 2.4;
    roundRect(ctx, 64, cY, W - 128, cH, 32); ctx.fill(); ctx.stroke();
    const hFs = fitFontSize(ctx, sl.heading || '', W - 210, Math.round(56 * fScale), 28, 900, fam);
    const afterH = drawWrappedRtl(ctx, sl.heading || '', W / 2, cY + 195, W - 210, hFs, Math.round(hFs * 1.38), txtCol, 'center', 900, 3, fam);
    drawWrappedRtl(ctx, sl.subtitle || '', W / 2, afterH + 22, W - 240, 24, 38, subCol, 'center', 700, 2, fam);
  } else {
    const statBoxW = blocks.length >= 2 ? 168 : 0;
    const heroTextW = inW - (statBoxW ? (statBoxW + 22) : 0);
    const heroY = 120;

    ctx.fillStyle = goldSolid;
    roundRect(ctx, W - padX - 6, heroY + 4, 6, 94, 3); ctx.fill();
    if (sl.tag) {
      ctx.textAlign = 'right'; ctx.fillStyle = isLight ? '#9B6E18' : goldSolid;
      ctx.font = '800 16px ' + fam; ctx.fillText(sl.tag.slice(0, 38), W - padX - 20, heroY + 20);
    }
    const hFs = fitFontSize(ctx, sl.heading || '', heroTextW - 24, Math.round(44 * fScale), 24, 900, fam);
    const afterTitleY = drawWrappedRtl(ctx, sl.heading || '', W - padX - 20, heroY + (sl.tag ? 62 : 44), heroTextW - 24, hFs, Math.round(hFs * 1.24), txtCol, 'right', 900, 2, fam);
    let heroBottom = afterTitleY;
    if (sl.subtitle && blocks.length <= 6) {
      heroBottom = drawWrappedRtl(ctx, sl.subtitle, W - padX - 20, afterTitleY + 2, heroTextW - 24, 18, 26, subCol, 'right', 600, 1, fam);
    }

    if (statBoxW) {
      const sH = Math.max(86, Math.min(106, heroBottom - heroY + 8));
      ctx.fillStyle = isLight ? 'rgba(107,15,26,0.08)' : 'rgba(245,196,81,0.13)';
      ctx.strokeStyle = goldSolid; ctx.lineWidth = 1.6;
      roundRect(ctx, padX, heroY + 2, statBoxW, sH, 18); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = isLight ? '#6B0F1A' : '#FDE68A';
      ctx.font = '900 36px ' + fam; ctx.fillText(String(blocks.length), padX + statBoxW / 2, heroY + Math.round(sH * 0.52));
      const statLbl = (sl.heroStat && !/^\d+$/.test(sl.heroStat.trim())) ? sl.heroStat.replace(/^\d+\s*/, '').slice(0, 16) : 'محاور أساسية';
      ctx.fillStyle = subCol; ctx.font = '800 14px ' + fam; ctx.fillText(statLbl || 'محاور أساسية', padX + statBoxW / 2, heroY + Math.round(sH * 0.84));
    }

    const gridTop = Math.max(heroBottom + 14, heroY + 112);
    const hasTakeaway = !!String(sl.takeaway || '').trim();
    const takeH = hasTakeaway ? 52 : 0;
    const availH = Math.max(240, (contentBot - (hasTakeaway ? takeH + 14 : 6)) - gridTop);
    const rects = computeAdaptiveGrid(blocks.length, padX, gridTop, inW, availH, arch);

    // Radial Mindmap center hub & bezier connectors
    if (arch === 'mindmap_radial' && rects.length >= 3) {
      const cx = padX + Math.round(inW / 2), cy = gridTop + Math.round(availH / 2);
      rects.forEach((rc, i) => {
        ctx.save();
        ctx.strokeStyle = accList[i % accList.length]; ctx.lineWidth = 2.6;
        const tx = rc.x > cx ? rc.x : rc.x + rc.w;
        const ty = rc.y + rc.h / 2;
        ctx.beginPath(); ctx.moveTo(cx, cy);
        ctx.bezierCurveTo(cx, ty, (cx + tx) / 2, ty, tx, ty);
        ctx.stroke();
        ctx.restore();
      });
      ctx.save();
      ctx.fillStyle = '#0B1D42'; ctx.strokeStyle = goldSolid; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(cx, cy, 64, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawWrappedRtl(ctx, (sl.heading || '').slice(0, 26), cx, cy + 4, 110, 17, 22, '#FDE68A', 'center', 900, 2, fam);
      ctx.restore();
    }

    // Comparison center divider
    if (arch === 'comparison_pro' && rects.length >= 2) {
      ctx.save();
      ctx.strokeStyle = 'rgba(245,196,81,0.35)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(W / 2, gridTop); ctx.lineTo(W / 2, gridTop + availH); ctx.stroke();
      ctx.restore();
    }

    // Render every single sculpted card (1..10!)
    rects.forEach((rc, i) => drawCard(ctx, rc, blocks[i], i, accList, goldSolid, txtCol, isLight, fam, fScale));

    if (hasTakeaway) {
      const ty = contentBot - takeH;
      ctx.fillStyle = isLight ? '#6B0F1A' : 'rgba(245,196,81,0.16)';
      ctx.strokeStyle = goldSolid; ctx.lineWidth = 1.6;
      roundRect(ctx, padX, ty, inW, takeH, 14); ctx.fill(); ctx.stroke();
      const tkFs = fitFontSize(ctx, sl.takeaway, inW - 40, 18.5, 13.5, 800, fam);
      drawWrappedRtl(ctx, sl.takeaway, W / 2, ty + Math.round(takeH * 0.63), inW - 40, tkFs, 24, isLight ? '#FFFFFF' : '#FFFBEB', 'center', 800, 1, fam);
    }
  }
  ctx.restore();

  // Footer with optional handwritten teacher signature image!
  ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.fillStyle = subCol; ctx.font = '700 17px ' + fam;
  ctx.fillText(($<HTMLInputElement>('st-subject')?.value.trim()) || appState.settings.schoolName, W - padX, H - 36);
  if (appState.cachedSigImg) {
    ctx.drawImage(appState.cachedSigImg, padX, H - 64, 150, 40);
  } else {
    ctx.textAlign = 'left'; ctx.fillStyle = isLight ? '#6B0F1A' : '#F5C451'; ctx.font = '900 24px ' + fam;
    ctx.fillText(appState.settings.signature, padX, H - 34);
  }

  ctx.restore();
  return {
    dataUrl: mime === 'image/jpeg' ? cv.toDataURL('image/jpeg', quality) : cv.toDataURL('image/png'),
    W: cv.width,
    H: cv.height
  };
}

function drawCard(
  ctx: CanvasRenderingContext2D,
  rc: CardRect,
  bk: PosterBlock,
  idx: number,
  accList: string[],
  goldSolid: string,
  txtCol: string,
  isLight: boolean,
  fam: string,
  fScale: number
): void {
  const { x, y, w, h, hero } = rc;
  const rad = h < 130 ? 16 : 22;
  const acc = accList[idx % accList.length];

  ctx.save();
  const cg = ctx.createLinearGradient(x, y, x, y + h);
  if (isLight) {
    cg.addColorStop(0, hero ? '#FFFFFF' : '#FDFBF6');
    cg.addColorStop(1, hero ? '#FAF2E1' : '#F6EFE0');
  } else {
    cg.addColorStop(0, hero ? 'rgba(26,52,104,0.92)' : 'rgba(15,28,58,0.88)');
    cg.addColorStop(1, hero ? 'rgba(10,22,48,0.95)' : 'rgba(8,16,36,0.92)');
  }
  ctx.fillStyle = cg;
  roundRect(ctx, x, y, w, h, rad); ctx.fill();

  ctx.save(); roundRect(ctx, x, y, w, h, rad); ctx.clip();
  ctx.fillStyle = hero ? goldSolid : acc;
  roundRect(ctx, x + w - 6, y + 14, 5, Math.max(22, h - 28), 3); ctx.fill();

  const badgeR = h < 120 ? 15 : 19;
  const bx = x + w - 20 - badgeR;
  const by = y + Math.round(h / 2);
  ctx.fillStyle = hero ? goldSolid : acc;
  ctx.beginPath(); ctx.arc(bx, by, badgeR, 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = 'center'; ctx.fillStyle = isLight ? '#FFFFFF' : '#050912';
  ctx.font = '900 ' + Math.round(badgeR * 1.05) + 'px ' + fam;
  ctx.fillText(String(idx + 1), bx, by + Math.round(badgeR * 0.36));

  const tx = bx - badgeR - 12;
  const maxW = Math.max(110, tx - (x + 14));
  const hasBody = !!String(bk.text || '').trim();
  let tFs = Math.round((h >= 190 ? 25 : (h >= 140 ? 21 : 18)) * fScale);
  let bFs = Math.round((h >= 190 ? 20 : (h >= 140 ? 17.5 : 15)) * fScale);
  let tLines: string[] = [], bLines: string[] = [], tLh = 0, bLh = 0, totalH = 0;

  for (let a = 0; a < 4; a++) {
    tLh = Math.round(tFs * 1.28); bLh = Math.round(bFs * 1.44);
    tLines = wrapRtlLines(ctx, bk.title || '', maxW, tFs, 900, fam).slice(0, 2);
    bLines = hasBody ? wrapRtlLines(ctx, bk.text || '', maxW, bFs, 700, fam) : [];
    const maxB = Math.max(1, Math.floor((h - 22 - tLines.length * tLh - (hasBody ? 4 : 0)) / bLh));
    if (bLines.length <= maxB || a === 3) {
      if (bLines.length > maxB) {
        bLines = bLines.slice(0, maxB);
        bLines[bLines.length - 1] = bLines[bLines.length - 1].replace(/\s*\S*$/, '') + '...';
      }
      totalH = tLines.length * tLh + (bLines.length ? (4 + bLines.length * bLh) : 0);
      break;
    }
    tFs = Math.max(15, tFs - 2); bFs = Math.max(13, bFs - 1.5);
  }

  let cy = y + Math.max(12, Math.round((h - totalH) / 2)) + Math.round(tFs * 0.85);
  ctx.direction = 'rtl'; ctx.textAlign = 'right';
  ctx.fillStyle = hero ? (isLight ? '#5C0E1B' : '#FDE68A') : (isLight ? '#5C0E1B' : acc);
  ctx.font = '900 ' + tFs + 'px ' + fam;
  tLines.forEach((ln) => { ctx.fillText(ln, tx, cy); cy += tLh; });
  if (bLines.length) {
    cy += 4; ctx.fillStyle = isLight ? '#2D241E' : txtCol; ctx.font = '700 ' + bFs + 'px ' + fam;
    bLines.forEach((ln) => { ctx.fillText(ln, tx, cy); cy += bLh; });
  }
  ctx.restore();

  ctx.strokeStyle = hero ? goldSolid : (isLight ? 'rgba(184,134,40,0.45)' : 'rgba(56,189,248,0.34)');
  ctx.lineWidth = hero ? 2.2 : 1.4;
  roundRect(ctx, x, y, w, h, rad); ctx.stroke();
  ctx.restore();
}
