import { appState } from '../core/state';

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
  const f = appState.settings.defaultFont || 'Cairo';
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
