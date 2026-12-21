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
  const topCone = ctx.createRadialGradient(W * 0.5, 0, 20, W * 0.5, H * 0.22, W * 0.65);
  topCone.addColorStop(0, 'rgba(96, 165, 250, 0.28)');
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
  ctx.strokeStyle = hg; ctx.lineWidth = 2.8;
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

/**
 * Procedural 3D Hero Sculpture (volumetric crystal sphere + golden orbit + bokeh rays)
 * Makes Cinematic Hero look like a real 3D stage even before AI image generation!
 */
function drawProcedural3DStage(ctx: CanvasRenderingContext2D, W: number, stageH: number, primary: string, accent: string): void {
  ctx.save();
  // Dramatic volumetric spotlight beams from top
  const cone = ctx.createRadialGradient(W * 0.25, -40, 20, W * 0.25, stageH * 0.55, W * 0.65);
  cone.addColorStop(0, 'rgba(56,189,248,0.42)');
  cone.addColorStop(0.5, 'rgba(30,58,138,0.18)');
  cone.addColorStop(1, 'rgba(4,8,18,0)');
  ctx.fillStyle = cone; ctx.fillRect(0, 0, W, stageH + 120);

  // Orbiting 3D golden elliptical halo on the left visual zone (balancing RTL title on right!)
  const cx = W * 0.22, cy = stageH * 0.54;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.28);
  ctx.strokeStyle = accent; ctx.lineWidth = 3.5; ctx.globalAlpha = 0.72;
  ctx.beginPath(); ctx.ellipse(0, 0, 148, 42, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.rotate(0.65);
  ctx.strokeStyle = primary; ctx.lineWidth = 2; ctx.globalAlpha = 0.55;
  ctx.beginPath(); ctx.ellipse(0, 0, 128, 34, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  // Translucent 3D crystal orb with specular highlight
  const orb = ctx.createRadialGradient(cx - 26, cy - 28, 8, cx, cy, 88);
  orb.addColorStop(0, '#FFFFFF');
  orb.addColorStop(0.22, primary);
  orb.addColorStop(0.65, '#0F2557');
  orb.addColorStop(1, 'rgba(4,8,18,0.1)');
  ctx.fillStyle = orb;
  ctx.beginPath(); ctx.arc(cx, cy, 86, 0, Math.PI * 2); ctx.fill();

  // Floating cinema bokeh particles
  const dots: Array<[number, number, number, string]> = [
    [cx + 118, cy - 55, 7, accent], [cx - 110, cy + 48, 5, '#FFFFFF'],
    [W * 0.52, stageH * 0.25, 4, primary], [cx + 75, cy + 72, 6, '#E879F9']
  ];
  dots.forEach(([x, y, r, col]) => {
    ctx.fillStyle = col; ctx.globalAlpha = 0.65;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  });

  // Smooth cinema fade into lower editorial canvas
  const fade = ctx.createLinearGradient(0, stageH - 70, 0, stageH + 20);
  fade.addColorStop(0, 'rgba(6,11,22,0)');
  fade.addColorStop(1, '#060B16');
  ctx.globalAlpha = 1; ctx.fillStyle = fade; ctx.fillRect(0, stageH - 70, W, 92);
  ctx.restore();
}

function drawIslamicRosette(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, col: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.globalAlpha = 0.16;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-r * 0.62, -r * 0.62, r * 1.24, r * 1.24);
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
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
      await Promise.race([
        Promise.all([
          document.fonts.load('700 28px Cairo'),
          document.fonts.load('900 44px Cairo'),
          document.fonts.load('700 36px Amiri'),
          document.fonts.ready
        ]),
        new Promise<void>((res) => setTimeout(res, 1200))
      ]);
    }
  } catch (_) {}
}

/**
 * BORDERLESS Editorial Item Renderer (used in Cinematic Hero & Magazine Ivory — zero clunky card cages!)
 */
function drawEditorialColumnItem(
  ctx: CanvasRenderingContext2D,
  rc: CardRect,
  bk: PosterBlock,
  idx: number,
  numCol: string,
  titleCol: string,
  bodyCol: string,
  dividerCol: string,
  fam: string,
  fScale: number
): void {
  const { x, y, w, h, hero } = rc;
  const numStr = String(idx + 1).padStart(2, '0');
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();

  // Top hairline editorial divider
  ctx.strokeStyle = hero ? numCol : dividerCol;
  ctx.lineWidth = hero ? 2.6 : 1.2;
  ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x + w, y + 2); ctx.stroke();

  // Monumental Magazine Numeral on the right
  const nFs = Math.round((h >= 150 ? 48 : 36) * fScale);
  ctx.direction = 'ltr'; ctx.textAlign = 'right';
  ctx.fillStyle = numCol; ctx.globalAlpha = hero ? 0.95 : 0.78;
  ctx.font = '900 ' + nFs + 'px ' + fam;
  ctx.fillText(numStr, x + w - 4, y + Math.round(h * 0.52) + Math.round(nFs * 0.25));
  ctx.globalAlpha = 1;

  // Crisp RTL Title & Body next to the giant numeral
  const tx = x + w - (nFs * 1.48);
  const maxW = Math.max(120, tx - x - 6);
  const tFs = Math.round((h >= 165 ? 26 : (h >= 125 ? 22 : 19)) * fScale);
  const bFs = Math.round((h >= 165 ? 20 : (h >= 125 ? 17.5 : 15.5)) * fScale);
  const tLines = wrapRtlLines(ctx, bk.title || '', maxW, tFs, 900, fam).slice(0, 2);
  const bLh = Math.round(bFs * 1.42), tLh = Math.round(tFs * 1.28);
  const maxB = Math.max(1, Math.floor((h - 24 - tLines.length * tLh) / bLh));
  const bLines = bk.text ? wrapRtlLines(ctx, bk.text, maxW, bFs, 600, fam).slice(0, maxB) : [];
  const totalH = tLines.length * tLh + (bLines.length ? (4 + bLines.length * bLh) : 0);
  let cy = y + Math.max(20, Math.round((h - totalH) / 2)) + Math.round(tFs * 0.78);

  ctx.direction = 'rtl'; ctx.textAlign = 'right';
  ctx.fillStyle = titleCol; ctx.font = '900 ' + tFs + 'px ' + fam;
  tLines.forEach((ln) => { ctx.fillText(ln, tx, cy); cy += tLh; });
  if (bLines.length) {
    cy += 3; ctx.fillStyle = bodyCol; ctx.font = '600 ' + bFs + 'px ' + fam;
    bLines.forEach((ln) => { ctx.fillText(ln, tx, cy); cy += bLh; });
  }
  ctx.restore();
}

/**
 * Floating Pill / Glass Callout Renderer (used for Mindmap, Snake Roadmap, Comparison & Sacred Heritage)
 */
function drawFloatingNode(
  ctx: CanvasRenderingContext2D,
  rc: CardRect,
  bk: PosterBlock,
  idx: number,
  accent: string,
  fillTop: string,
  fillBot: string,
  titleCol: string,
  bodyCol: string,
  fam: string,
  fScale: number,
  hideBadge = false
): void {
  const { x, y, w, h, hero } = rc;
  const rad = Math.min(28, Math.round(h * 0.24));
  ctx.save();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, fillTop); g.addColorStop(1, fillBot);
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, rad); ctx.fill();
  ctx.strokeStyle = hero ? '#F5C451' : accent; ctx.lineWidth = hero ? 2.2 : 1.5;
  roundRect(ctx, x, y, w, h, rad); ctx.stroke();

  ctx.save(); roundRect(ctx, x, y, w, h, rad); ctx.clip();
  let rightPad = 20;
  if (!hideBadge) {
    const r = h < 115 ? 14 : 18;
    const bx = x + w - 18 - r, by = y + Math.round(h / 2);
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = '#060B16'; ctx.font = '900 ' + Math.round(r * 1.05) + 'px ' + fam;
    ctx.fillText(String(idx + 1), bx, by + Math.round(r * 0.36));
    rightPad = 18 + r * 2 + 12;
  }

  const tx = x + w - rightPad;
  const maxW = Math.max(95, w - rightPad - 16);
  const tFs = Math.round((h >= 155 ? 23 : (h >= 115 ? 20 : 17.5)) * fScale);
  const bFs = Math.round((h >= 155 ? 18 : (h >= 115 ? 16 : 14)) * fScale);
  const tLh = Math.round(tFs * 1.26), bLh = Math.round(bFs * 1.42);
  const tLines = wrapRtlLines(ctx, bk.title || '', maxW, tFs, 900, fam).slice(0, 2);
  const maxB = Math.max(1, Math.floor((h - 18 - tLines.length * tLh) / bLh));
  const bLines = bk.text ? wrapRtlLines(ctx, bk.text, maxW, bFs, 600, fam).slice(0, maxB) : [];
  const totH = tLines.length * tLh + (bLines.length ? (3 + bLines.length * bLh) : 0);
  let cy = y + Math.max(12, Math.round((h - totH) / 2)) + Math.round(tFs * 0.8);

  ctx.direction = 'rtl'; ctx.textAlign = 'right';
  ctx.fillStyle = titleCol; ctx.font = '900 ' + tFs + 'px ' + fam;
  tLines.forEach((ln) => { ctx.fillText(ln, tx, cy); cy += tLh; });
  if (bLines.length) {
    cy += 3; ctx.fillStyle = bodyCol; ctx.font = '600 ' + bFs + 'px ' + fam;
    bLines.forEach((ln) => { ctx.fillText(ln, tx, cy); cy += bLh; });
  }
  ctx.restore();
  ctx.restore();
}

export function renderPosterCanvas(
  slideIdx: number,
  scale = 1.5,
  mime: 'image/png' | 'image/jpeg' = 'image/png',
  quality = 0.96
): { dataUrl: string; W: number; H: number } {
  const sl = appState.studioSlides[slideIdx];
  if (!sl) return { dataUrl: '', W: 1080, H: 1080 };
  const ratio = ($<HTMLSelectElement>('st-ratio')?.value) || '4:5';
  const { W, H } = dimsForRatio(ratio);
  const cv = document.createElement('canvas');
  cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const ctx = cv.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
  ctx.save(); ctx.scale(scale, scale);

  const arch = appState.studioArch || 'keynote_3d';
  const isIvory = arch === 'swiss_editorial';
  const isHeritage = arch === 'heritage_gold';
  const total = appState.studioSlides.length;
  const scrim = Number($<HTMLSelectElement>('st-scrim')?.value || 0.65);
  const fam = isHeritage ? 'Amiri, Cairo, serif' : activeFontFam();
  const blocks = Array.isArray(sl.blocks) ? sl.blocks.slice(0, 10) : [];
  const fScale = sl.fontScale || 1;
  const offX = sl.offsetX || 0, offY = sl.offsetY || 0;

  const dynAccent = appState.extractedPalette?.accent || '#F5C451';
  const dynPrimary = appState.extractedPalette?.primary || '#38BDF8';
  const padX = 56, inW = W - padX * 2;

  // ================= 1. DISTINCT FULL-CANVAS ATMOSPHERE PER STYLE =================
  if (isIvory && !appState.studioBgImg) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#FFFDF8'); g.addColorStop(0.55, '#F8F2E6'); g.addColorStop(1, '#EFE5D1');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Subtle editorial vertical column hairline
    ctx.strokeStyle = 'rgba(184,134,40,0.14)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W / 2, 260); ctx.lineTo(W / 2, H - 90); ctx.stroke();
  } else if (arch === 'arabic_editorial' && !appState.studioBgImg) {
    // True Dual-Tone Split Canvas (Right Sapphire vs Left Deep Burgundy/Amethyst)
    const gR = ctx.createLinearGradient(W / 2, 0, W, H);
    gR.addColorStop(0, '#0D234A'); gR.addColorStop(1, '#061024');
    ctx.fillStyle = gR; ctx.fillRect(W / 2, 0, W / 2, H);
    const gL = ctx.createLinearGradient(0, 0, W / 2, H);
    gL.addColorStop(0, '#2B1230'); gL.addColorStop(1, '#10081A');
    ctx.fillStyle = gL; ctx.fillRect(0, 0, W / 2, H);
  } else if (appState.studioBgImg) {
    if (arch === 'keynote_3d') {
      // Top hero showcase shows the 3D AI photo vividly, then fades smoothly into deep slate below!
      ctx.fillStyle = '#060B16'; ctx.fillRect(0, 0, W, H);
      const heroBandH = Math.round(H * 0.42);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, heroBandH + 40); ctx.clip();
      drawBgPhotoCover(ctx, appState.studioBgImg, W, heroBandH + 40, Math.min(0.45, scrim * 0.65));
      ctx.restore();
      const fade = ctx.createLinearGradient(0, heroBandH - 110, 0, heroBandH + 44);
      fade.addColorStop(0, 'rgba(6,11,22,0)'); fade.addColorStop(1, '#060B16');
      ctx.fillStyle = fade; ctx.fillRect(0, heroBandH - 110, W, 160);
    } else {
      drawBgPhotoCover(ctx, appState.studioBgImg, W, H, scrim);
    }
  } else if (isHeritage) {
    const g = ctx.createRadialGradient(W * 0.5, H * 0.15, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.9);
    g.addColorStop(0, '#2A1D0E'); g.addColorStop(0.55, '#130D07'); g.addColorStop(1, '#080503');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    drawIslamicRosette(ctx, W / 2, H * 0.32, 310, '#F5C451');
  } else if (arch === 'visual_roadmap') {
    const g = ctx.createRadialGradient(W * 0.8, H * 0.1, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.9);
    g.addColorStop(0, '#0C3B31'); g.addColorStop(0.55, '#061B1B'); g.addColorStop(1, '#030C0E');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else {
    const g = ctx.createRadialGradient(W * 0.72, H * 0.1, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.92);
    g.addColorStop(0, '#132A5C'); g.addColorStop(0.52, '#060D1F'); g.addColorStop(1, '#030711');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (arch === 'keynote_3d') drawProcedural3DStage(ctx, W, Math.round(H * 0.34), dynPrimary, dynAccent);
  }

  if (!isIvory) drawSpotlightAndHorizon(ctx, W, H, arch === 'visual_roadmap' ? '#10B981' : (isHeritage ? '#F5C451' : '#E879F9'));

  const txtCol = isIvory ? '#1B1612' : '#FFFFFF';
  const subCol = isIvory ? '#665649' : '#CBD5E1';
  const primaryAcc = isIvory ? '#6B0F1A' : (arch === 'visual_roadmap' ? '#34D399' : dynAccent);

  // Heritage gilded double frame ONLY on Sacred Heritage & Ivory Magazine (Cinematic Hero stays borderless full-bleed!)
  if (isHeritage || isIvory) {
    ctx.strokeStyle = isIvory ? '#6B0F1A' : 'rgba(245,196,81,0.52)';
    ctx.lineWidth = isIvory ? 3.5 : 2;
    roundRect(ctx, 24, 24, W - 48, H - 48, isHeritage ? 18 : 6); ctx.stroke();
    if (isHeritage) {
      ctx.strokeStyle = 'rgba(245,196,81,0.28)'; ctx.lineWidth = 1;
      roundRect(ctx, 34, 34, W - 68, H - 68, 12); ctx.stroke();
    }
  }

  // ================= 2. MASTHEAD & HERO TYPOGRAPHY =================
  drawVectorShield(ctx, W - 72, 68, 19, isIvory ? '#6B0F1A' : 'rgba(245,196,81,0.18)', primaryAcc);
  ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.fillStyle = txtCol;
  ctx.font = '900 22px Cairo, sans-serif'; ctx.fillText(appState.settings.schoolName, W - 104, 75);

  if (total > 1) {
    const pill = (slideIdx + 1) + ' من ' + total;
    ctx.font = '900 18px Cairo, sans-serif';
    const pw = Math.max(106, Math.ceil(ctx.measureText(pill).width) + 30);
    ctx.fillStyle = primaryAcc; roundRect(ctx, padX, 49, pw, 36, 18); ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = isIvory ? '#FFFFFF' : '#050912';
    ctx.fillText(pill, padX + pw / 2, 74);
  } else {
    ctx.direction = 'ltr'; ctx.textAlign = 'left'; ctx.fillStyle = subCol;
    ctx.font = '900 18px Cairo, sans-serif'; ctx.fillText(String(blocks.length).padStart(2, '0') + ' • 2027', padX, 74);
    ctx.direction = 'rtl';
  }

  ctx.save();
  ctx.translate(offX, offY);
  const contentBot = H - 86;

  if (sl.layout === 'cover') {
    const hFs = fitFontSize(ctx, sl.heading || '', W - 150, Math.round(62 * fScale), 30, 900, fam);
    const afterH = drawWrappedRtl(ctx, sl.heading || '', W / 2, Math.round(H * 0.44), W - 150, hFs, Math.round(hFs * 1.35), txtCol, 'center', 900, 3, fam);
    drawWrappedRtl(ctx, sl.subtitle || '', W / 2, afterH + 24, W - 200, 24, 38, subCol, 'center', 700, 2, fam);
  } else {
    const heroY = arch === 'keynote_3d' ? 148 : 118;
    let heroBottom = heroY + 95;

    if (isHeritage) {
      // Centered monumental calligraphic header
      if (sl.tag) {
        ctx.textAlign = 'center'; ctx.fillStyle = '#F5C451'; ctx.font = '800 18px Cairo, sans-serif';
        ctx.fillText('❖  ' + sl.tag.slice(0, 36) + '  ❖', W / 2, heroY + 18);
      }
      const hFs = fitFontSize(ctx, sl.heading || '', inW - 60, Math.round(54 * fScale), 30, 700, 'Amiri, serif');
      heroBottom = drawWrappedRtl(ctx, sl.heading || '', W / 2, heroY + 74, inW - 60, hFs, Math.round(hFs * 1.25), '#FDE68A', 'center', 700, 2, 'Amiri, serif');
      ctx.strokeStyle = 'rgba(245,196,81,0.5)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(W * 0.25, heroBottom + 6); ctx.lineTo(W * 0.75, heroBottom + 6); ctx.stroke();
      heroBottom += 18;
    } else if (arch === 'keynote_3d') {
      // Right-aligned monumental magazine headline paired with the 3D artwork on the left!
      const titleW = Math.round(inW * 0.62);
      if (sl.tag) {
        ctx.textAlign = 'right'; ctx.fillStyle = dynPrimary; ctx.font = '800 18px Cairo, sans-serif';
        ctx.fillText(sl.tag.slice(0, 36), W - padX, heroY + 12);
      }
      const hFs = fitFontSize(ctx, sl.heading || '', titleW, Math.round(52 * fScale), 28, 900, fam);
      heroBottom = drawWrappedRtl(ctx, sl.heading || '', W - padX, heroY + 66, titleW, hFs, Math.round(hFs * 1.22), '#FFFFFF', 'right', 900, 2, fam);
      if (sl.subtitle) heroBottom = drawWrappedRtl(ctx, sl.subtitle, W - padX, heroBottom + 6, titleW, 19, 28, '#CBD5E1', 'right', 600, 2, fam);
      heroBottom = Math.max(heroBottom + 18, Math.round(H * 0.34));
    } else {
      // Editorial Masthead (Magazine Ivory / Mindmap / Roadmap / Comparison)
      if (isIvory) {
        ctx.fillStyle = '#6B0F1A'; ctx.fillRect(padX, heroY - 6, inW, 6);
      }
      if (sl.tag) {
        ctx.textAlign = 'right'; ctx.fillStyle = isIvory ? '#9B6E18' : primaryAcc;
        ctx.font = '800 16px Cairo, sans-serif'; ctx.fillText(sl.tag.slice(0, 38), W - padX, heroY + 24);
      }
      const hFs = fitFontSize(ctx, sl.heading || '', inW - 140, Math.round(46 * fScale), 26, 900, fam);
      heroBottom = drawWrappedRtl(ctx, sl.heading || '', W - padX, heroY + 72, inW - 140, hFs, Math.round(hFs * 1.24), txtCol, 'right', 900, 2, fam);
      // Clean typographic numeral badge on left
      ctx.direction = 'ltr'; ctx.textAlign = 'left';
      ctx.fillStyle = primaryAcc; ctx.font = '900 54px Cairo, sans-serif';
      ctx.fillText(String(blocks.length).padStart(2, '0'), padX, heroY + 76);
      ctx.direction = 'rtl';
    }

    // ================= 3. RENDER CONTENT ACCORDING TO VISUAL WORLD =================
    const hasTake = !!String(sl.takeaway || '').trim();
    const takeH = hasTake ? 50 : 0;
    const gridTop = heroBottom + 12;
    const availH = Math.max(240, (contentBot - (hasTake ? takeH + 14 : 6)) - gridTop);
    const rects = computeAdaptiveGrid(blocks.length, padX, gridTop, inW, availH, arch);
    const accList = [dynPrimary, dynAccent, '#A78BFA', '#34D399', '#FB7185', '#38BDF8', '#F5C451'];

    if (arch === 'keynote_3d' || arch === 'swiss_editorial') {
      // BORDERLESS Editorial Typography Columns (Zero clunky rectangle boxes!)
      rects.forEach((rc, i) => drawEditorialColumnItem(
        ctx, rc, blocks[i], i,
        isIvory ? (i === 0 ? '#6B0F1A' : '#B88628') : (i === 0 ? '#F5C451' : accList[i % accList.length]),
        isIvory ? '#1B1612' : '#FFFFFF',
        isIvory ? '#4A3F35' : '#CBD5E1',
        isIvory ? 'rgba(184,134,40,0.4)' : 'rgba(148,163,184,0.28)',
        fam, fScale
      ));
    } else if (arch === 'visual_roadmap') {
      // TRUE Sweeping S-Curve Luminous Highway with 3D Milestone Pins!
      if (rects.length > 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(52,211,153,0.45)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath();
        rects.forEach((rc, i) => {
          const px = rc.pinX || W / 2, py = rc.pinY || rc.y;
          if (i === 0) ctx.moveTo(px, py);
          else {
            const prev = rects[i - 1];
            const ppx = prev.pinX || W / 2, ppy = prev.pinY || prev.y;
            const midY = (ppy + py) / 2;
            ctx.bezierCurveTo(ppx, midY, px, midY, px, py);
          }
        });
        ctx.stroke();
        ctx.strokeStyle = '#A7F3D0'; ctx.lineWidth = 2.5; ctx.setLineDash([8, 8]); ctx.stroke();
        ctx.restore();
      }
      rects.forEach((rc, i) => {
        const px = rc.pinX || W / 2, py = rc.pinY || rc.y;
        const col = i === 0 ? '#F5C451' : accList[i % accList.length];
        // Glowing 3D milestone pin
        ctx.save();
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, 24, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3; ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillStyle = '#041310'; ctx.font = '900 22px Cairo, sans-serif';
        ctx.fillText(String(i + 1), px, py + 8);
        ctx.restore();
        drawFloatingNode(ctx, rc, blocks[i], i, col, 'rgba(12,42,40,0.82)', 'rgba(6,24,26,0.9)', '#A7F3D0', '#E2E8F0', fam, fScale, true);
      });
    } else if (arch === 'visual_explainer') {
      // TRUE Radial Mindmap with Orbital Rings & Luminous Bezier Veins!
      const cx = W / 2, cy = gridTop + Math.round(availH / 2);
      ctx.save();
      ctx.strokeStyle = 'rgba(56,189,248,0.12)'; ctx.lineWidth = 1.5;
      [120, 220, 340].forEach((r) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); });
      rects.forEach((rc, i) => {
        const col = accList[i % accList.length];
        const tx = rc.side === 'right' ? rc.x : rc.x + rc.w;
        const ty = rc.y + rc.h / 2;
        ctx.strokeStyle = col; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.bezierCurveTo(cx, ty, (cx + tx) / 2, ty, tx, ty); ctx.stroke();
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(tx, ty, 5, 0, Math.PI * 2); ctx.fill();
      });
      // Sculpted glowing core hub
      const hubG = ctx.createRadialGradient(cx, cy - 16, 10, cx, cy, 80);
      hubG.addColorStop(0, '#1E3A8A'); hubG.addColorStop(1, '#07132B');
      ctx.fillStyle = hubG; ctx.strokeStyle = '#F5C451'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 78, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawWrappedRtl(ctx, (sl.heading || '').slice(0, 28), cx, cy + 4, 134, 18, 24, '#FDE68A', 'center', 900, 3, fam);
      ctx.restore();
      rects.forEach((rc, i) => drawFloatingNode(ctx, rc, blocks[i], i, accList[i % accList.length], 'rgba(15,32,68,0.88)', 'rgba(8,18,40,0.92)', '#FDE68A', '#E2E8F0', fam, fScale));
    } else if (arch === 'arabic_editorial') {
      // Glowing center comparison spine + alternating warm/cool nodes
      ctx.save();
      ctx.strokeStyle = '#F5C451'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.moveTo(W / 2, gridTop); ctx.lineTo(W / 2, gridTop + availH); ctx.stroke();
      ctx.restore();
      rects.forEach((rc, i) => {
        const isR = rc.side === 'right';
        drawFloatingNode(
          ctx, rc, blocks[i], i,
          isR ? '#38BDF8' : '#F5C451',
          isR ? 'rgba(14,42,84,0.86)' : 'rgba(66,24,62,0.86)',
          isR ? 'rgba(8,22,48,0.92)' : 'rgba(32,12,34,0.92)',
          isR ? '#7DD3FC' : '#FDE68A',
          '#F1F5F9', fam, fScale
        );
      });
    } else {
      // Sacred Calligraphy Heritage Bands
      rects.forEach((rc, i) => drawFloatingNode(
        ctx, rc, blocks[i], i, '#F5C451',
        'rgba(46,32,14,0.72)', 'rgba(24,16,8,0.86)',
        '#FDE68A', '#F5EFE2', fam, fScale
      ));
    }

    if (hasTake) {
      const ty = contentBot - takeH;
      ctx.fillStyle = isIvory ? '#6B0F1A' : 'rgba(245,196,81,0.16)';
      ctx.strokeStyle = isIvory ? '#6B0F1A' : primaryAcc; ctx.lineWidth = 1.5;
      roundRect(ctx, padX, ty, inW, takeH, 12); ctx.fill(); ctx.stroke();
      const tkFs = fitFontSize(ctx, sl.takeaway, inW - 40, 18.5, 13.5, 800, 'Cairo, sans-serif');
      drawWrappedRtl(ctx, sl.takeaway, W / 2, ty + Math.round(takeH * 0.63), inW - 40, tkFs, 24, isIvory ? '#FFFFFF' : '#FFFBEB', 'center', 800, 1, 'Cairo, sans-serif');
    }
  }
  ctx.restore();

  // Footer with optional handwritten teacher signature
  ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.fillStyle = subCol; ctx.font = '700 17px Cairo, sans-serif';
  ctx.fillText(($<HTMLInputElement>('st-subject')?.value.trim()) || appState.settings.schoolName, W - padX, H - 34);
  if (appState.cachedSigImg) {
    ctx.drawImage(appState.cachedSigImg, padX, H - 62, 150, 40);
  } else {
    ctx.textAlign = 'left'; ctx.fillStyle = isIvory ? '#6B0F1A' : '#F5C451'; ctx.font = '900 24px Cairo, sans-serif';
    ctx.fillText(appState.settings.signature, padX, H - 32);
  }

  ctx.restore();
  const outW = cv.width, outH = cv.height;
  const dataUrl = mime === 'image/jpeg' ? cv.toDataURL('image/jpeg', quality) : cv.toDataURL('image/png');
  cv.width = 0; cv.height = 0;
  return { dataUrl, W: outW, H: outH };
}
